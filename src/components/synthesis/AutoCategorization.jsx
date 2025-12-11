import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FolderTree, Loader2, Edit2, HelpCircle, MoveHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";

const BUCKETS = [
  { value: 'cause', label: 'Cause', color: 'bg-red-100 text-red-700 border-red-300' },
  { value: 'effect', label: 'Effect', color: 'bg-orange-100 text-orange-700 border-orange-300' },
  { value: 'resource', label: 'Resource', color: 'bg-green-100 text-green-700 border-green-300' },
  { value: 'constraint', label: 'Constraint', color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
  { value: 'stakeholder', label: 'Stakeholder', color: 'bg-blue-100 text-blue-700 border-blue-300' },
  { value: 'risk', label: 'Risk', color: 'bg-purple-100 text-purple-700 border-purple-300' },
  { value: 'opportunity', label: 'Opportunity', color: 'bg-teal-100 text-teal-700 border-teal-300' },
  { value: 'assumption', label: 'Assumption', color: 'bg-pink-100 text-pink-700 border-pink-300' },
  { value: 'dependency', label: 'Dependency', color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  { value: 'unknown', label: 'Unknown', color: 'bg-slate-100 text-slate-700 border-slate-300' }
];

export default function AutoCategorization({ project, user }) {
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [showExplanation, setShowExplanation] = useState({});
  const queryClient = useQueryClient();

  const categorizeMutation = useMutation({
    mutationFn: async () => {
      setIsCategorizing(true);

      const inputs = project.raw_inputs || [];
      if (inputs.length === 0) {
        throw new Error("No inputs to categorize");
      }

      const prompt = `You are a systems analysis expert. Classify each fact into predefined buckets with multi-label support.

Available buckets: Cause, Effect, Resource, Constraint, Stakeholder, Risk, Opportunity, Assumption, Dependency, Unknown

Facts:
${inputs.map((inp, i) => `${i + 1}. ${inp.content}`).join('\n')}

For each fact, assign:
1. Primary bucket (highest relevance)
2. Confidence score (0-1)
3. Secondary buckets (if applicable)
4. Brief reasoning (1-2 sentences explaining why this bucket)

Return as JSON:
{
  "classifications": [
    {
      "fact_index": 0,
      "fact_content": "...",
      "primary_bucket": "cause",
      "confidence": 0.85,
      "secondary_buckets": ["dependency"],
      "reasoning": "This describes a root cause because..."
    }
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            classifications: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  fact_index: { type: "number" },
                  fact_content: { type: "string" },
                  primary_bucket: { type: "string" },
                  confidence: { type: "number" },
                  secondary_buckets: { type: "array", items: { type: "string" } },
                  reasoning: { type: "string" }
                }
              }
            }
          }
        }
      });

      const updatedInputs = inputs.map((inp, idx) => {
        const classification = response.classifications.find(c => c.fact_index === idx);
        return {
          ...inp,
          classification: classification ? {
            primary_bucket: classification.primary_bucket,
            confidence: classification.confidence,
            secondary_buckets: classification.secondary_buckets || [],
            reasoning: classification.reasoning,
            manually_edited: false
          } : null
        };
      });

      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: updatedInputs,
        classification_metadata: {
          last_classified: new Date().toISOString(),
          total_classified: response.classifications.length,
          manual_edits: 0
        }
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      setIsCategorizing(false);
    },
    onError: (error) => {
      alert(error.message);
      setIsCategorizing(false);
    }
  });

  const updateBucketMutation = useMutation({
    mutationFn: async ({ index, newBucket }) => {
      const inputs = project.raw_inputs || [];
      const updatedInputs = [...inputs];
      
      updatedInputs[index] = {
        ...updatedInputs[index],
        classification: {
          ...updatedInputs[index].classification,
          primary_bucket: newBucket,
          manually_edited: true,
          edited_by: user.email,
          edited_at: new Date().toISOString()
        }
      };

      const manualEditsCount = (project.classification_metadata?.manual_edits || 0) + 1;

      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: updatedInputs,
        classification_metadata: {
          ...project.classification_metadata,
          manual_edits: manualEditsCount,
          last_edit: new Date().toISOString(),
          needs_recalculation: true
        }
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      setEditingIndex(null);
    }
  });

  const classifiedInputs = (project.raw_inputs || []).filter(inp => inp.classification);

  const getBucketColor = (bucket) => {
    return BUCKETS.find(b => b.value === bucket)?.color || 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderTree className="w-5 h-5" />
              Auto-Categorization
            </div>
            {project.classification_metadata?.manual_edits > 0 && (
              <Badge variant="outline" className="bg-amber-50 text-amber-700">
                {project.classification_metadata.manual_edits} manual edits
              </Badge>
            )}
          </CardTitle>
          <p className="text-sm text-slate-600">
            Multi-label classification into predefined buckets
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => categorizeMutation.mutate()}
            disabled={isCategorizing || (project.raw_inputs || []).length === 0}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
          >
            {isCategorizing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Classifying...
              </>
            ) : (
              <>
                <FolderTree className="w-4 h-4 mr-2" />
                {classifiedInputs.length > 0 ? 'Re-classify All Facts' : 'Classify All Facts'}
              </>
            )}
          </Button>

          {(project.raw_inputs || []).length === 0 && (
            <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded">
              Add inputs first before categorizing
            </p>
          )}

          {project.classification_metadata?.needs_recalculation && (
            <p className="text-sm text-orange-600 bg-orange-50 p-3 rounded flex items-center gap-2">
              <MoveHorizontal className="w-4 h-4" />
              Manual edits detected. Downstream components may need recalculation.
            </p>
          )}
        </CardContent>
      </Card>

      {classifiedInputs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Classified Facts ({classifiedInputs.length})</CardTitle>
            <div className="flex flex-wrap gap-2 mt-3">
              {BUCKETS.map(bucket => {
                const count = classifiedInputs.filter(inp => inp.classification.primary_bucket === bucket.value).length;
                return count > 0 ? (
                  <Badge key={bucket.value} className={bucket.color}>
                    {bucket.label}: {count}
                  </Badge>
                ) : null;
              })}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {classifiedInputs.map((input, index) => {
                const actualIndex = (project.raw_inputs || []).indexOf(input);
                const classification = input.classification;
                const isEditing = editingIndex === actualIndex;
                const showExplain = showExplanation[actualIndex];

                return (
                  <motion.div
                    key={actualIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-white rounded-lg border-2 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex-1">
                        <p className="text-sm text-slate-700 mb-2">{input.content}</p>
                        <div className="flex flex-wrap gap-2 items-center">
                          {isEditing ? (
                            <Select 
                              value={classification.primary_bucket}
                              onValueChange={(val) => {
                                updateBucketMutation.mutate({ index: actualIndex, newBucket: val });
                              }}
                            >
                              <SelectTrigger className="w-40">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {BUCKETS.map(bucket => (
                                  <SelectItem key={bucket.value} value={bucket.value}>
                                    {bucket.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge className={`${getBucketColor(classification.primary_bucket)} border`}>
                              {BUCKETS.find(b => b.value === classification.primary_bucket)?.label || classification.primary_bucket}
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-xs">
                            {Math.round(classification.confidence * 100)}%
                          </Badge>
                          {classification.secondary_buckets?.map(bucket => (
                            <Badge key={bucket} variant="outline" className="text-xs">
                              +{BUCKETS.find(b => b.value === bucket)?.label || bucket}
                            </Badge>
                          ))}
                          {classification.manually_edited && (
                            <Badge className="text-xs bg-blue-100 text-blue-700">
                              Manually Edited
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowExplanation(prev => ({ ...prev, [actualIndex]: !prev[actualIndex] }))}
                          title="Explain why this categorization"
                        >
                          <HelpCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingIndex(isEditing ? null : actualIndex)}
                          disabled={updateBucketMutation.isPending}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <AnimatePresence>
                      {showExplain && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-3 p-3 bg-blue-50 rounded border border-blue-200"
                        >
                          <p className="text-sm text-blue-900">
                            <strong>Why {BUCKETS.find(b => b.value === classification.primary_bucket)?.label}?</strong>
                            <br />
                            {classification.reasoning}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <Progress value={classification.confidence * 100} className="h-1 mt-2" />
                  </motion.div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}