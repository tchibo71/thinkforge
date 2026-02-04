import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, Loader2, AlertTriangle, Sparkles, RefreshCw, DollarSign, HelpCircle, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const PATTERN_TYPES = {
  bottleneck: { label: 'Bottleneck', icon: AlertTriangle, color: 'bg-red-100 text-red-700 border-red-300' },
  unused_resource: { label: 'Unused Resource', icon: RefreshCw, color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
  contradiction: { label: 'Contradiction', icon: AlertTriangle, color: 'bg-orange-100 text-orange-700 border-orange-300' },
  feedback_loop: { label: 'Feedback Loop', icon: RefreshCw, color: 'bg-purple-100 text-purple-700 border-purple-300' },
  leverage_point: { label: 'Leverage Point', icon: Sparkles, color: 'bg-green-100 text-green-700 border-green-300' },
  cluster: { label: 'Emergent Cluster', icon: Target, color: 'bg-blue-100 text-blue-700 border-blue-300' },
  repeating_theme: { label: 'Repeating Theme', icon: TrendingUp, color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  hidden_dependency: { label: 'Hidden Dependency', icon: HelpCircle, color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  critical_path: { label: 'Critical Path', icon: TrendingUp, color: 'bg-cyan-100 text-cyan-700 border-cyan-300' },
  resource_conflict: { label: 'Resource Conflict', icon: AlertTriangle, color: 'bg-rose-100 text-rose-700 border-rose-300' },
  synergy: { label: 'Synergy', icon: Sparkles, color: 'bg-emerald-100 text-emerald-700 border-emerald-300' },
  risk_cluster: { label: 'Risk Cluster', icon: AlertTriangle, color: 'bg-amber-100 text-amber-700 border-amber-300' }
};

export default function PatternSurfacer({ project, user }) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [expandedPattern, setExpandedPattern] = useState(null);
  const queryClient = useQueryClient();

  const analyzePatternsMutation = useMutation({
    mutationFn: async () => {
      console.log('[PatternSurfacer] Starting pattern analysis...');
      
      const relationships = project.relationships || [];
      const inputs = project.raw_inputs || [];
      
      if (relationships.length === 0) {
        throw new Error("Build relationships first to detect patterns");
      }

      if (inputs.length === 0) {
        throw new Error("No inputs available for pattern analysis");
      }

      console.log('[PatternSurfacer] Analyzing', relationships.length, 'relationships');

      const isBusiness = project.domain === 'Business';

      const prompt = `You are an advanced systems analysis expert using graph theory, network analysis, and AI pattern recognition. Analyze this relationship graph to detect ALL patterns with deep analysis.

Domain: ${project.domain}
Facts:
${inputs.map((inp, i) => `[${i}] ${inp.content}`).join('\n')}

Relationships (edges):
${relationships.map(r => `[${r.from_index}] --${r.type}--> [${r.to_index}] (confidence: ${r.confidence})`).join('\n')}

Detect and analyze using ADVANCED techniques:
1. **Bottlenecks**: High-degree nodes (many incoming/outgoing connections) that constrain flow
2. **Unused Resources**: Resource nodes with low out-degree (underutilized)
3. **Contradictions**: Facts that contradict each other via relationship paths
4. **Feedback Loops**: Cycles in the graph (positive/negative feedback)
5. **Leverage Points**: Nodes whose change would cascade to many downstream nodes
6. **Emergent Clusters**: Community detection - groups of highly connected nodes
7. **Repeating Themes**: Similar patterns appearing multiple times
8. **Hidden Dependencies**: Non-obvious indirect connections
9. **Critical Paths**: Longest path determining system timeline
10. **Resource Conflicts**: Competing demands on same resource
11. **Synergies**: Complementary nodes that amplify each other
12. **Risk Clusters**: Concentrated risk areas

For each detected pattern:
- Identify the pattern type
- List affected node indices
- Calculate impact score (0-1)
- Provide actionable interventions/suggestions
- Write "Why this matters" explanation (teaching insight)

${isBusiness ? `
BUSINESS MODE ENABLED:
For clusters that represent potential revenue streams:
- Estimate profit potential score (0-1)
- Suggest revenue/effort heuristic (low/medium/high for each)
- Provide monetization strategies (specific tactics)
` : ''}

Return as JSON:
{
  "patterns": [
    {
      "type": "bottleneck",
      "impact_score": 0.82,
      "affected_nodes": [3, 7],
      "description": "...",
      "interventions": ["...", "..."],
      "why_matters": "...",
      "profit_potential": 0.75,
      "revenue_effort": {"revenue": "high", "effort": "medium"},
      "monetization_strategies": ["..."]
    }
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            patterns: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: { type: "string" },
                  impact_score: { type: "number" },
                  affected_nodes: { type: "array", items: { type: "number" } },
                  description: { type: "string" },
                  interventions: { type: "array", items: { type: "string" } },
                  why_matters: { type: "string" },
                  profit_potential: { type: "number" },
                  revenue_effort: { 
                    type: "object",
                    properties: {
                      revenue: { type: "string" },
                      effort: { type: "string" }
                    }
                  },
                  monetization_strategies: { type: "array", items: { type: "string" } }
                }
              }
            }
          }
        }
      });

      console.log('[PatternSurfacer] LLM response:', response);

      // VALIDATION
      if (!response || !response.patterns) {
        throw new Error('LLM returned invalid pattern response');
      }

      if (!Array.isArray(response.patterns)) {
        throw new Error('Patterns is not an array');
      }

      const sortedPatterns = response.patterns
        .filter(p => p && p.type && p.impact_score !== undefined)
        .sort((a, b) => b.impact_score - a.impact_score);

      console.log('[PatternSurfacer] Detected', sortedPatterns.length, 'patterns');

      const updatedProject = await base44.entities.SystemsSynthesis.update(project.id, {
        patterns: sortedPatterns,
        pattern_metadata: {
          last_analyzed: new Date().toISOString(),
          total_patterns: sortedPatterns.length,
          high_impact: sortedPatterns.filter(p => p.impact_score >= 0.7).length,
          domain: project.domain,
          analysis_version: (project.pattern_metadata?.analysis_version || 0) + 1
        }
      });

      console.log('[PatternSurfacer] SUCCESS - Patterns saved');
      return updatedProject;
    },
    onSuccess: (updatedProject) => {
      console.log('[PatternSurfacer] onSuccess');
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      setIsAnalyzing(false);
    },
    onError: (error) => {
      console.error('[PatternSurfacer] ERROR:', error);
      alert(`Pattern Analysis Failed: ${error.message || 'Unknown error'}`);
      setIsAnalyzing(false);
    }
  });

  const patterns = project.patterns || [];
  const inputs = project.raw_inputs || [];
  const isBusiness = project.domain === 'Business';

  const getPatternIcon = (type) => {
    const Icon = PATTERN_TYPES[type]?.icon || TrendingUp;
    return Icon;
  };

  const getPatternColor = (type) => {
    return PATTERN_TYPES[type]?.color || 'bg-slate-100 text-slate-700';
  };

  const getImpactColor = (score) => {
    if (score >= 0.8) return 'text-red-600';
    if (score >= 0.6) return 'text-orange-600';
    return 'text-yellow-600';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Pattern Detector
            </div>
            {project.pattern_metadata && (
              <Badge variant="outline">
                {project.pattern_metadata.high_impact} high-impact patterns
              </Badge>
            )}
          </CardTitle>
          <p className="text-sm text-slate-600">
            Graph analysis: bottlenecks, leverage points, clusters, and insights
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => {
              setIsAnalyzing(true);
              analyzePatternsMutation.mutate();
            }}
            disabled={isAnalyzing || (project.relationships || []).length === 0}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 h-12 text-base font-semibold"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing Patterns... (30-60 seconds)
              </>
            ) : (
              <>
                <TrendingUp className="w-4 h-4 mr-2" />
                {patterns.length > 0 ? 'Re-analyze Patterns' : 'Detect All Patterns'}
              </>
            )}
          </Button>

          {(project.relationships || []).length === 0 && (
            <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded">
              Build relationship graph first to detect patterns
            </p>
          )}
        </CardContent>
      </Card>

      {patterns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Detected Patterns ({patterns.length})</CardTitle>
            <p className="text-sm text-slate-500">Ranked by impact score</p>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="space-y-3">
              {patterns.map((pattern, index) => {
                const Icon = getPatternIcon(pattern.type);
                const hasProfit = isBusiness && pattern.profit_potential > 0;

                return (
                  <AccordionItem key={index} value={`pattern-${index}`}>
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="border-2 rounded-lg overflow-hidden"
                    >
                      <AccordionTrigger className="hover:no-underline p-4">
                        <div className="flex items-center justify-between w-full pr-4">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${getPatternColor(pattern.type)}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="text-left">
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold">
                                  {PATTERN_TYPES[pattern.type]?.label || pattern.type}
                                </h3>
                                {hasProfit && (
                                  <Badge className="bg-green-600 text-white text-xs">
                                    <DollarSign className="w-3 h-3 mr-1" />
                                    Profit Potential
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-slate-600 mt-1">{pattern.description}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className={`text-sm font-bold ${getImpactColor(pattern.impact_score)}`}>
                                Impact: {(pattern.impact_score * 100).toFixed(0)}
                              </p>
                              <Progress value={pattern.impact_score * 100} className="h-1 w-20" />
                            </div>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="px-4 pb-4 space-y-4">
                          {/* Affected Nodes */}
                          <div>
                            <p className="text-sm font-semibold text-slate-700 mb-2">Affected Nodes:</p>
                            <div className="flex flex-wrap gap-2">
                              {pattern.affected_nodes.map(nodeIdx => (
                                <Badge key={nodeIdx} variant="outline" className="text-xs">
                                  [{nodeIdx}] {inputs[nodeIdx]?.content?.substring(0, 40)}...
                                </Badge>
                              ))}
                            </div>
                          </div>

                          {/* Why This Matters */}
                          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                            <div className="flex items-start gap-2">
                              <HelpCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold text-blue-900 mb-1">Why This Matters</p>
                                <p className="text-sm text-blue-800">{pattern.why_matters}</p>
                              </div>
                            </div>
                          </div>

                          {/* Interventions */}
                          <div>
                            <p className="text-sm font-semibold text-slate-700 mb-2">Suggested Interventions:</p>
                            <ul className="space-y-2">
                              {pattern.interventions?.map((intervention, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm">
                                  <Target className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                                  <span className="text-slate-700">{intervention}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Business Mode: Profit Potential */}
                          {hasProfit && (
                            <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-lg border-2 border-green-300">
                              <div className="flex items-center gap-2 mb-3">
                                <DollarSign className="w-5 h-5 text-green-700" />
                                <h4 className="font-bold text-green-900">Profit Potential Analysis</h4>
                              </div>
                              <div className="grid grid-cols-2 gap-4 mb-3">
                                <div>
                                  <p className="text-xs text-green-700 mb-1">Profit Score</p>
                                  <div className="flex items-center gap-2">
                                    <Progress value={pattern.profit_potential * 100} className="flex-1 h-2" />
                                    <span className="font-bold text-green-900">
                                      {(pattern.profit_potential * 100).toFixed(0)}%
                                    </span>
                                  </div>
                                </div>
                                <div className="space-y-1">
                                  <div className="flex justify-between text-xs">
                                    <span className="text-green-700">Revenue:</span>
                                    <Badge className="bg-green-600 text-white text-xs">
                                      {pattern.revenue_effort?.revenue || 'N/A'}
                                    </Badge>
                                  </div>
                                  <div className="flex justify-between text-xs">
                                    <span className="text-green-700">Effort:</span>
                                    <Badge variant="outline" className="text-xs">
                                      {pattern.revenue_effort?.effort || 'N/A'}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                              {pattern.monetization_strategies && pattern.monetization_strategies.length > 0 && (
                                <div>
                                  <p className="text-sm font-semibold text-green-900 mb-2">Monetization Strategies:</p>
                                  <ul className="space-y-1">
                                    {pattern.monetization_strategies.map((strategy, i) => (
                                      <li key={i} className="flex items-start gap-2 text-sm">
                                        <Sparkles className="w-4 h-4 text-green-700 flex-shrink-0 mt-0.5" />
                                        <span className="text-green-800">{strategy}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </AccordionContent>
                    </motion.div>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </CardContent>
        </Card>
      )}
    </div>
  );
}