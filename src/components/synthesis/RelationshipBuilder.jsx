import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Network, Loader2, Check, X, ArrowRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { motion, AnimatePresence } from "framer-motion";

const RELATIONSHIP_TYPES = [
  { value: 'depends_on', label: 'Depends On', color: 'bg-blue-100 text-blue-700' },
  { value: 'enables', label: 'Enables', color: 'bg-green-100 text-green-700' },
  { value: 'causes', label: 'Causes', color: 'bg-red-100 text-red-700' },
  { value: 'limits', label: 'Limits', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'contradicts', label: 'Contradicts', color: 'bg-orange-100 text-orange-700' },
  { value: 'exception_to', label: 'Exception To', color: 'bg-purple-100 text-purple-700' },
  { value: 'correlates_with', label: 'Correlates With', color: 'bg-teal-100 text-teal-700' },
  { value: 'part_of', label: 'Part Of', color: 'bg-indigo-100 text-indigo-700' }
];

export default function RelationshipBuilder({ project, user }) {
  const [isBuilding, setIsBuilding] = useState(false);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.6);
  const [expertMode, setExpertMode] = useState(false);
  const [activeTab, setActiveTab] = useState("graph");
  const queryClient = useQueryClient();

  const buildRelationshipsMutation = useMutation({
    mutationFn: async () => {
      setIsBuilding(true);

      const inputs = project.raw_inputs || [];
      if (inputs.length < 2) {
        throw new Error("Need at least 2 inputs to build relationships");
      }

      const inferenceDepth = expertMode ? 3 : 2;
      const verbosity = expertMode ? "concise" : "detailed";

      const prompt = `You are a systems analysis expert. Analyze all pairs/groups of facts to identify relationships.

Available relationship types: depends_on, enables, causes, limits, contradicts, exception_to, correlates_with, part_of

Facts:
${inputs.map((inp, i) => `[${i}] ${inp.content}`).join('\n')}

For each candidate relationship:
1. Identify the relationship type
2. Provide confidence score (0-1)
3. Write a short rationale (${verbosity} style)
4. Rank by confidence

Also generate multi-hop inferences (chains of reasoning) up to depth ${inferenceDepth}:
- Depth 1: Direct relationships (A -> B)
- Depth 2: Two-step chains (A -> B -> C)
- Depth 3: Three-step chains (A -> B -> C -> D)

For each inference, provide:
- Chain path (fact indices)
- Inference text (what can we conclude?)
- Provenance sentence (how we got there)
- Confidence score

Return as JSON:
{
  "relationships": [
    {
      "from_index": 0,
      "to_index": 1,
      "type": "depends_on",
      "confidence": 0.85,
      "rationale": "...",
      "status": "suggested"
    }
  ],
  "inferences": [
    {
      "chain": [0, 1, 2],
      "depth": 2,
      "inference_text": "...",
      "provenance": "From fact 0 + fact 1, we can infer...",
      "confidence": 0.75
    }
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            relationships: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  from_index: { type: "number" },
                  to_index: { type: "number" },
                  type: { type: "string" },
                  confidence: { type: "number" },
                  rationale: { type: "string" },
                  status: { type: "string" }
                }
              }
            },
            inferences: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  chain: { type: "array", items: { type: "number" } },
                  depth: { type: "number" },
                  inference_text: { type: "string" },
                  provenance: { type: "string" },
                  confidence: { type: "number" }
                }
              }
            }
          }
        }
      });

      const acceptedRelationships = response.relationships.filter(r => r.confidence >= confidenceThreshold);
      const suggestedRelationships = response.relationships.filter(r => r.confidence < confidenceThreshold);

      return base44.entities.SystemsSynthesis.update(project.id, {
        relationships: acceptedRelationships.map(r => ({ ...r, status: 'accepted' })),
        suggested_relationships: suggestedRelationships,
        inferences: response.inferences || [],
        graph_metadata: {
          nodes: inputs.length,
          edges: acceptedRelationships.length,
          threshold: confidenceThreshold,
          expert_mode: expertMode,
          last_built: new Date().toISOString()
        }
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      setIsBuilding(false);
    },
    onError: (error) => {
      alert(error.message);
      setIsBuilding(false);
    }
  });

  const acceptRelationshipMutation = useMutation({
    mutationFn: async (relationship) => {
      const currentRelationships = project.relationships || [];
      const currentSuggested = project.suggested_relationships || [];
      
      return base44.entities.SystemsSynthesis.update(project.id, {
        relationships: [...currentRelationships, { ...relationship, status: 'accepted', accepted_by: user.email }],
        suggested_relationships: currentSuggested.filter(r => 
          !(r.from_index === relationship.from_index && r.to_index === relationship.to_index && r.type === relationship.type)
        )
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
    }
  });

  const rejectRelationshipMutation = useMutation({
    mutationFn: async (relationship) => {
      const currentSuggested = project.suggested_relationships || [];
      
      return base44.entities.SystemsSynthesis.update(project.id, {
        suggested_relationships: currentSuggested.filter(r => 
          !(r.from_index === relationship.from_index && r.to_index === relationship.to_index && r.type === relationship.type)
        )
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
    }
  });

  const relationships = project.relationships || [];
  const suggestedRelationships = project.suggested_relationships || [];
  const inferences = project.inferences || [];
  const inputs = project.raw_inputs || [];

  const getRelationshipColor = (type) => {
    return RELATIONSHIP_TYPES.find(r => r.value === type)?.color || 'bg-slate-100 text-slate-700';
  };

  const groupedSuggestions = RELATIONSHIP_TYPES.reduce((acc, type) => {
    acc[type.value] = suggestedRelationships.filter(r => r.type === type.value);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Network className="w-5 h-5" />
              Relationship Engine
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExpertMode(!expertMode)}
              className={expertMode ? 'bg-purple-100' : ''}
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {expertMode ? 'Expert' : 'Standard'} Mode
            </Button>
          </CardTitle>
          <p className="text-sm text-slate-600">
            Graph construction with multi-hop inference {expertMode && '(depth 3, concise)'}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Confidence Threshold: {confidenceThreshold.toFixed(2)}</Label>
            <Slider
              value={[confidenceThreshold]}
              onValueChange={(val) => setConfidenceThreshold(val[0])}
              min={0.3}
              max={0.9}
              step={0.05}
              className="mt-2"
            />
            <p className="text-xs text-slate-500 mt-1">
              Relationships above this threshold are auto-accepted into the graph
            </p>
          </div>

          <Button
            onClick={() => buildRelationshipsMutation.mutate()}
            disabled={isBuilding || (project.raw_inputs || []).length < 2}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
          >
            {isBuilding ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Building Graph...
              </>
            ) : (
              <>
                <Network className="w-4 h-4 mr-2" />
                Build Relationship Graph
              </>
            )}
          </Button>

          {(project.raw_inputs || []).length < 2 && (
            <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded">
              Add at least 2 inputs to build relationships
            </p>
          )}

          {project.graph_metadata && (
            <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg text-sm">
              <div>
                <p className="text-slate-600">Nodes</p>
                <p className="font-semibold">{project.graph_metadata.nodes}</p>
              </div>
              <div>
                <p className="text-slate-600">Edges</p>
                <p className="font-semibold">{project.graph_metadata.edges}</p>
              </div>
              <div>
                <p className="text-slate-600">Inferences</p>
                <p className="font-semibold">{inferences.length}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {(relationships.length > 0 || suggestedRelationships.length > 0 || inferences.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Graph Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid grid-cols-3 mb-4">
                <TabsTrigger value="graph">
                  Graph ({relationships.length})
                </TabsTrigger>
                <TabsTrigger value="suggestions">
                  Suggestions ({suggestedRelationships.length})
                </TabsTrigger>
                <TabsTrigger value="inferences">
                  Inferences ({inferences.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="graph" className="space-y-3">
                {relationships.map((rel, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-4 bg-white rounded-lg border-2"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <Badge className={getRelationshipColor(rel.type)}>
                        {RELATIONSHIP_TYPES.find(r => r.value === rel.type)?.label || rel.type}
                      </Badge>
                      <Badge variant="outline">
                        {Math.round(rel.confidence * 100)}% confidence
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-start gap-2">
                        <span className="text-xs text-slate-500 mt-1">From:</span>
                        <p className="text-sm text-slate-700 flex-1">{inputs[rel.from_index]?.content}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 mx-2" />
                      <div className="flex items-start gap-2">
                        <span className="text-xs text-slate-500 mt-1">To:</span>
                        <p className="text-sm text-slate-700 flex-1">{inputs[rel.to_index]?.content}</p>
                      </div>
                    </div>
                    {rel.rationale && (
                      <div className="mt-3 p-2 bg-blue-50 rounded border border-blue-200">
                        <p className="text-xs font-semibold text-blue-900 mb-1">Why this relationship?</p>
                        <p className="text-xs text-blue-800 italic">{rel.rationale}</p>
                      </div>
                    )}
                    <Progress value={rel.confidence * 100} className="h-1 mt-2" />
                  </motion.div>
                ))}
                {relationships.length === 0 && (
                  <p className="text-center text-slate-500 py-8">No accepted relationships yet</p>
                )}
              </TabsContent>

              <TabsContent value="suggestions" className="space-y-4">
                {RELATIONSHIP_TYPES.map(type => {
                  const suggestions = groupedSuggestions[type.value] || [];
                  if (suggestions.length === 0) return null;

                  return (
                    <div key={type.value} className="space-y-2">
                      <h3 className="font-semibold text-sm text-slate-700 flex items-center gap-2">
                        <Badge className={type.color}>{type.label}</Badge>
                        <span className="text-slate-500">({suggestions.length})</span>
                      </h3>
                      {suggestions.map((rel, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-3 bg-amber-50 rounded-lg border border-amber-200"
                        >
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex-1 text-sm">
                              <p className="text-slate-700 mb-1">
                                <strong>[{rel.from_index}]</strong> → <strong>[{rel.to_index}]</strong>
                              </p>
                              <p className="text-xs text-slate-600">{inputs[rel.from_index]?.content}</p>
                              <ArrowRight className="w-3 h-3 text-slate-400 my-1" />
                              <p className="text-xs text-slate-600">{inputs[rel.to_index]?.content}</p>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => acceptRelationshipMutation.mutate(rel)}
                                disabled={acceptRelationshipMutation.isPending}
                                className="text-green-600 hover:bg-green-50"
                              >
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => rejectRelationshipMutation.mutate(rel)}
                                disabled={rejectRelationshipMutation.isPending}
                                className="text-red-600 hover:bg-red-50"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          {rel.rationale && (
                            <p className="text-xs text-slate-600 italic p-2 bg-white rounded">
                              {rel.rationale}
                            </p>
                          )}
                          <Badge variant="outline" className="text-xs mt-2">
                            {Math.round(rel.confidence * 100)}% confidence
                          </Badge>
                        </motion.div>
                      ))}
                    </div>
                  );
                })}
                {suggestedRelationships.length === 0 && (
                  <p className="text-center text-slate-500 py-8">No pending suggestions</p>
                )}
              </TabsContent>

              <TabsContent value="inferences" className="space-y-3">
                {inferences.map((inf, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-4 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg border-2 border-purple-200"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <Badge className="bg-purple-600 text-white">
                        Depth {inf.depth} Chain
                      </Badge>
                      <Badge variant="outline">
                        {Math.round(inf.confidence * 100)}% confidence
                      </Badge>
                    </div>
                    <div className="space-y-2 mb-3">
                      <p className="text-sm font-semibold text-slate-900">Inference:</p>
                      <p className="text-sm text-slate-700 bg-white p-3 rounded">
                        {inf.inference_text}
                      </p>
                    </div>
                    <div className="text-xs text-slate-600 space-y-1">
                      <p className="font-medium">Chain Path:</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        {inf.chain.map((idx, i) => (
                          <React.Fragment key={i}>
                            <Badge variant="outline" className="text-xs">
                              [{idx}]
                            </Badge>
                            {i < inf.chain.length - 1 && <ArrowRight className="w-3 h-3" />}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                    {inf.provenance && (
                      <p className="text-xs text-purple-700 mt-3 p-2 bg-white/70 rounded italic">
                        {inf.provenance}
                      </p>
                    )}
                  </motion.div>
                ))}
                {inferences.length === 0 && (
                  <p className="text-center text-slate-500 py-8">No inferences generated yet</p>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}