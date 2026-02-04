import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, Target, Plus, Minus, Edit2, RotateCcw, TrendingUp, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion, AnimatePresence } from "framer-motion";
import { Switch } from "@/components/ui/switch";

const OBJECTIVES = [
  { value: 'maximize_profit', label: 'Maximize Profit' },
  { value: 'minimize_cost', label: 'Minimize Cost' },
  { value: 'maximize_robustness', label: 'Maximize Robustness' },
  { value: 'minimize_complexity', label: 'Minimize Complexity' },
  { value: 'maximize_efficiency', label: 'Maximize Efficiency' }
];

export default function OptimizationEngine({ project, user }) {
  const [objective, setObjective] = useState('maximize_efficiency');
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [activeTab, setActiveTab] = useState("controls");
  const [editingFact, setEditingFact] = useState(null);
  const [showSnapshot, setShowSnapshot] = useState(false);
  const queryClient = useQueryClient();

  const inputs = project.raw_inputs || [];
  const relationships = project.relationships || [];
  
  // Save snapshot before changes
  const createSnapshot = () => {
    return {
      inputs: JSON.parse(JSON.stringify(inputs)),
      relationships: JSON.parse(JSON.stringify(relationships)),
      patterns: JSON.parse(JSON.stringify(project.patterns || [])),
      proposals: JSON.parse(JSON.stringify(project.proposals || [])),
      timestamp: new Date().toISOString()
    };
  };

  const toggleFactMutation = useMutation({
    mutationFn: async ({ factIndex, enabled }) => {
      const snapshot = createSnapshot();
      const updatedInputs = [...inputs];
      updatedInputs[factIndex] = {
        ...updatedInputs[factIndex],
        enabled: enabled,
        modified: true
      };

      // Incremental recalc: only affected relationships
      const affectedRelationships = relationships.filter(r => 
        r.from_index === factIndex || r.to_index === factIndex
      );

      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: updatedInputs,
        optimization_history: [
          ...(project.optimization_history || []),
          {
            action: enabled ? 'enable_fact' : 'disable_fact',
            fact_index: factIndex,
            snapshot: snapshot,
            affected_relationships: affectedRelationships.length,
            timestamp: new Date().toISOString()
          }
        ]
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const changeRelationshipWeightMutation = useMutation({
    mutationFn: async ({ relationshipIndex, newConfidence }) => {
      const snapshot = createSnapshot();
      const updatedRelationships = [...relationships];
      updatedRelationships[relationshipIndex] = {
        ...updatedRelationships[relationshipIndex],
        confidence: newConfidence,
        modified: true
      };

      return base44.entities.SystemsSynthesis.update(project.id, {
        relationships: updatedRelationships,
        optimization_history: [
          ...(project.optimization_history || []),
          {
            action: 'change_weight',
            relationship_index: relationshipIndex,
            old_confidence: relationships[relationshipIndex].confidence,
            new_confidence: newConfidence,
            snapshot: snapshot,
            timestamp: new Date().toISOString()
          }
        ]
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const optimizeForObjectiveMutation = useMutation({
    mutationFn: async () => {
      console.log('[OptimizationEngine] Starting optimization for:', objective);
      
      const snapshot = createSnapshot();
      
      if (inputs.length === 0) {
        throw new Error('No inputs to optimize');
      }

      console.log('[OptimizationEngine] Optimizing', inputs.length, 'inputs,', relationships.length, 'relationships');

      const prompt = `You are an advanced AI systems optimization expert using simulated annealing, genetic algorithms, and reinforcement learning principles. Analyze this system and suggest 5-8 high-impact optimizations for: ${objective}.

Current System:
Facts: ${inputs.length}
Relationships: ${relationships.length}
Patterns: ${(project.patterns || []).length}
Domain: ${project.domain}

Facts (first 20):
${inputs.slice(0, 20).map((inp, i) => `[${i}] ${inp.content} (enabled: ${inp.enabled !== false})`).join('\n')}

Relationships (sample):
${relationships.slice(0, 15).map(r => `[${r.from_index}] --${r.type}--> [${r.to_index}] (conf: ${r.confidence})`).join('\n')}

Objective: ${OBJECTIVES.find(o => o.value === objective)?.label}

Use advanced AI optimization techniques:
- Graph restructuring (add/remove nodes/edges)
- Weight optimization (gradient-based adjustments)
- Resource reallocation (constraint satisfaction)
- Category refinement (clustering optimization)
- Pathway optimization (critical path analysis)
- Risk mitigation (monte carlo simulation)
- Synergy creation (combinatorial optimization)

For each suggestion:
1. Change description
2. Impact score (0-1) on objective
3. Risk score (0-1)
4. Expected outcome
5. Rationale

Return as JSON:
{
  "suggestions": [
    {
      "change_type": "remove_fact|add_relationship|change_weight|add_resource",
      "description": "...",
      "impact_score": 0.85,
      "risk_score": 0.2,
      "expected_outcome": "...",
      "rationale": "...",
      "affected_nodes": [0, 1],
      "parameters": {}
    }
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            suggestions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  change_type: { type: "string" },
                  description: { type: "string" },
                  impact_score: { type: "number" },
                  risk_score: { type: "number" },
                  expected_outcome: { type: "string" },
                  rationale: { type: "string" },
                  affected_nodes: { type: "array", items: { type: "number" } },
                  parameters: { type: "object" }
                }
              }
            }
          }
        }
      });

      console.log('[OptimizationEngine] LLM response:', response);

      // VALIDATION
      if (!response || !response.suggestions) {
        throw new Error('LLM returned invalid optimization response');
      }

      if (!Array.isArray(response.suggestions)) {
        throw new Error('Suggestions is not an array');
      }

      const sortedSuggestions = response.suggestions
        .filter(s => s && s.impact_score !== undefined)
        .sort((a, b) => b.impact_score - a.impact_score);

      console.log('[OptimizationEngine] Generated', sortedSuggestions.length, 'suggestions');

      const updatedProject = await base44.entities.SystemsSynthesis.update(project.id, {
        optimization_suggestions: sortedSuggestions,
        optimization_metadata: {
          objective: objective,
          generated_at: new Date().toISOString(),
          snapshot: snapshot,
          optimization_version: (project.optimization_metadata?.optimization_version || 0) + 1
        }
      });

      console.log('[OptimizationEngine] SUCCESS - Suggestions saved');
      return updatedProject;
    },
    onSuccess: (updatedProject) => {
      console.log('[OptimizationEngine] onSuccess');
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      setIsOptimizing(false);
    },
    onError: (error) => {
      console.error('[OptimizationEngine] ERROR:', error);
      alert(`Optimization Failed: ${error.message || 'Unknown error'}`);
      setIsOptimizing(false);
    }
  });

  const applySuggestionMutation = useMutation({
    mutationFn: async (suggestion) => {
      const snapshot = createSnapshot();
      let updates = {};

      // Apply the change based on type
      if (suggestion.change_type === 'remove_fact') {
        const updatedInputs = [...inputs];
        suggestion.affected_nodes.forEach(idx => {
          updatedInputs[idx] = { ...updatedInputs[idx], enabled: false };
        });
        updates.raw_inputs = updatedInputs;
      } else if (suggestion.change_type === 'change_weight') {
        const updatedRelationships = [...relationships];
        // Apply weight change logic
        updates.relationships = updatedRelationships;
      }

      updates.optimization_history = [
        ...(project.optimization_history || []),
        {
          action: 'apply_suggestion',
          suggestion: suggestion,
          snapshot: snapshot,
          timestamp: new Date().toISOString()
        }
      ];

      return base44.entities.SystemsSynthesis.update(project.id, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const undoMutation = useMutation({
    mutationFn: async () => {
      const history = project.optimization_history || [];
      if (history.length === 0) throw new Error("No changes to undo");

      const lastChange = history[history.length - 1];
      const snapshot = lastChange.snapshot;

      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: snapshot.inputs,
        relationships: snapshot.relationships,
        patterns: snapshot.patterns,
        proposals: snapshot.proposals,
        optimization_history: history.slice(0, -1)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const suggestions = project.optimization_suggestions || [];
  const history = project.optimization_history || [];

  const getDiff = () => {
    if (history.length === 0) return null;
    const latest = history[history.length - 1];
    return {
      action: latest.action,
      timestamp: latest.timestamp,
      details: latest
    };
  };

  const diff = getDiff();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Optimization Engine
            </div>
            <div className="flex items-center gap-2">
              {history.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => undoMutation.mutate()}
                  disabled={undoMutation.isPending}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Undo ({history.length})
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSnapshot(!showSnapshot)}
              >
                {showSnapshot ? 'Hide' : 'Show'} Diff
              </Button>
            </div>
          </CardTitle>
          <p className="text-sm text-slate-600">
            Incremental optimization with targeted search
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Optimization Objective</Label>
            <Select value={objective} onValueChange={setObjective}>
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OBJECTIVES.map(obj => (
                  <SelectItem key={obj.value} value={obj.value}>
                    {obj.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={() => {
              setIsOptimizing(true);
              optimizeForObjectiveMutation.mutate();
            }}
            disabled={isOptimizing || inputs.length === 0}
            className="w-full bg-gradient-to-r from-orange-600 to-red-600 h-12 text-base font-semibold"
          >
            {isOptimizing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Running Optimization... (30-60 seconds)
              </>
            ) : (
              <>
                <Target className="w-4 h-4 mr-2" />
                Optimize for {OBJECTIVES.find(o => o.value === objective)?.label}
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Diff Snapshot */}
      <AnimatePresence>
        {showSnapshot && diff && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card className="border-2 border-orange-300">
              <CardHeader className="bg-orange-50">
                <CardTitle className="text-sm">Latest Change Snapshot</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <Badge>{diff.action}</Badge>
                    <span className="text-xs text-slate-500">
                      {new Date(diff.timestamp).toLocaleString()}
                    </span>
                  </div>
                  {diff.details.affected_relationships !== undefined && (
                    <p className="text-slate-700">
                      Affected relationships: {diff.details.affected_relationships}
                    </p>
                  )}
                  {diff.details.old_confidence !== undefined && (
                    <div className="flex items-center gap-2">
                      <span>Weight: {diff.details.old_confidence.toFixed(2)}</span>
                      <span>→</span>
                      <span className="font-bold">{diff.details.new_confidence.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Card>
        <CardContent className="pt-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="controls">Variable Controls</TabsTrigger>
              <TabsTrigger value="suggestions">
                Suggestions ({suggestions.length})
              </TabsTrigger>
              <TabsTrigger value="history">History ({history.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="controls" className="space-y-4">
              <div>
                <h4 className="font-semibold mb-3">Fact Toggles</h4>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {inputs.map((inp, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border">
                      <div className="flex-1 mr-3">
                        <p className="text-sm text-slate-700">
                          [{index}] {inp.content}
                        </p>
                      </div>
                      <Switch
                        checked={inp.enabled !== false}
                        onCheckedChange={(enabled) => toggleFactMutation.mutate({ factIndex: index, enabled })}
                        disabled={toggleFactMutation.isPending}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3">Relationship Weights</h4>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {relationships.slice(0, 10).map((rel, index) => (
                    <div key={index} className="p-3 bg-slate-50 rounded-lg border">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-slate-600">
                          [{rel.from_index}] → [{rel.to_index}] ({rel.type})
                        </p>
                        <Badge variant="outline">{rel.confidence.toFixed(2)}</Badge>
                      </div>
                      <Slider
                        value={[rel.confidence]}
                        onValueChange={(val) => changeRelationshipWeightMutation.mutate({ relationshipIndex: index, newConfidence: val[0] })}
                        min={0.1}
                        max={1.0}
                        step={0.05}
                        className="mt-2"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="suggestions" className="space-y-3">
              {suggestions.map((suggestion, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="p-4 bg-gradient-to-br from-orange-50 to-red-50 rounded-lg border-2 border-orange-300"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className="bg-orange-600 text-white">
                          {suggestion.change_type}
                        </Badge>
                        <Badge variant="outline" className="text-green-700">
                          Impact: {(suggestion.impact_score * 100).toFixed(0)}%
                        </Badge>
                        <Badge variant="outline" className="text-red-700">
                          Risk: {(suggestion.risk_score * 100).toFixed(0)}%
                        </Badge>
                      </div>
                      <h4 className="font-semibold text-slate-900 mb-1">{suggestion.description}</h4>
                      <p className="text-sm text-slate-700 mb-2">{suggestion.expected_outcome}</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => applySuggestionMutation.mutate(suggestion)}
                      disabled={applySuggestionMutation.isPending}
                      className="bg-orange-600 hover:bg-orange-700"
                    >
                      Apply
                    </Button>
                  </div>
                  <div className="p-3 bg-white rounded border">
                    <p className="text-xs text-slate-600">
                      <strong>Rationale:</strong> {suggestion.rationale}
                    </p>
                  </div>
                  {suggestion.affected_nodes.length > 0 && (
                    <div className="mt-2 flex gap-1 flex-wrap">
                      {suggestion.affected_nodes.map(nodeIdx => (
                        <Badge key={nodeIdx} variant="outline" className="text-xs">
                          [{nodeIdx}]
                        </Badge>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
              {suggestions.length === 0 && (
                <p className="text-center text-slate-500 py-8">
                  Run optimization to get suggestions
                </p>
              )}
            </TabsContent>

            <TabsContent value="history" className="space-y-2">
              {history.slice().reverse().map((item, index) => (
                <div key={index} className="p-3 bg-slate-50 rounded-lg border">
                  <div className="flex items-center justify-between">
                    <div>
                      <Badge className="mb-1">{item.action}</Badge>
                      <p className="text-xs text-slate-600">
                        {new Date(item.timestamp).toLocaleString()}
                      </p>
                    </div>
                    {item.affected_relationships !== undefined && (
                      <Badge variant="outline">
                        {item.affected_relationships} relationships affected
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
              {history.length === 0 && (
                <p className="text-center text-slate-500 py-8">
                  No optimization history yet
                </p>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}