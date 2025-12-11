import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brain, Loader2, Sparkles, TrendingUp, AlertTriangle, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";

export default function AIAnalyst({ project, user }) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState("insights");
  const queryClient = useQueryClient();

  const runAIAnalysisMutation = useMutation({
    mutationFn: async () => {
      setIsAnalyzing(true);

      const inputs = project.raw_inputs || [];
      const relationships = project.relationships || [];
      const patterns = project.patterns || [];

      const prompt = `You are an advanced AI systems analyst. Perform comprehensive analysis on this system.

Facts: ${inputs.length}
Relationships: ${relationships.length}
Patterns: ${patterns.length}
Domain: ${project.domain}

System Overview:
${inputs.slice(0, 30).map((inp, i) => `[${i}] ${inp.content}`).join('\n')}

Relationships (sample):
${relationships.slice(0, 20).map(r => `[${r.from_index}] --${r.type}--> [${r.to_index}]`).join('\n')}

Provide deep analysis:
1. Key Insights (3-5): Non-obvious discoveries about the system
2. Strengths (3-5): What works well
3. Weaknesses (3-5): Critical gaps or issues
4. Recommendations (5-8): Actionable improvements ranked by impact
5. Risk Assessment (3-5): Potential failure points
6. Opportunities (3-5): Unrealized potential
7. System Health Score (0-100): Overall system quality
8. Complexity Score (0-100): System complexity level
9. Efficiency Score (0-100): How efficient the system is
10. Next Steps: Prioritized roadmap

Return as JSON with detailed explanations.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            insights: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  impact: { type: "string" },
                  confidence: { type: "number" }
                }
              }
            },
            strengths: { type: "array", items: { type: "string" } },
            weaknesses: { type: "array", items: { type: "string" } },
            recommendations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  priority: { type: "string" },
                  impact_score: { type: "number" },
                  effort: { type: "string" }
                }
              }
            },
            risks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  risk: { type: "string" },
                  severity: { type: "string" },
                  mitigation: { type: "string" }
                }
              }
            },
            opportunities: { type: "array", items: { type: "string" } },
            system_health_score: { type: "number" },
            complexity_score: { type: "number" },
            efficiency_score: { type: "number" },
            next_steps: { type: "array", items: { type: "string" } }
          }
        }
      });

      return base44.entities.SystemsSynthesis.update(project.id, {
        ai_analysis: response,
        ai_analysis_metadata: {
          analyzed_at: new Date().toISOString(),
          inputs_count: inputs.length,
          relationships_count: relationships.length
        }
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      setIsAnalyzing(false);
    },
    onError: (error) => {
      alert(error.message);
      setIsAnalyzing(false);
    }
  });

  const analysis = project.ai_analysis;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            AI System Analyst
          </CardTitle>
          <p className="text-sm text-slate-600">
            Comprehensive AI-powered system analysis and recommendations
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => runAIAnalysisMutation.mutate()}
            disabled={isAnalyzing || (project.raw_inputs || []).length === 0}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-600"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing System...
              </>
            ) : (
              <>
                <Brain className="w-4 h-4 mr-2" />
                {analysis ? 'Re-run AI Analysis' : 'Run AI Analysis'}
              </>
            )}
          </Button>

          {(project.raw_inputs || []).length === 0 && (
            <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded">
              Add inputs and build relationships first
            </p>
          )}
        </CardContent>
      </Card>

      {analysis && (
        <>
          {/* System Scores */}
          <Card className="border-2 border-blue-200">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50">
              <CardTitle className="text-lg">System Health Metrics</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">System Health</span>
                    <Badge className="bg-green-600">{analysis.system_health_score}/100</Badge>
                  </div>
                  <Progress value={analysis.system_health_score} className="h-3" />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Complexity</span>
                    <Badge className="bg-orange-600">{analysis.complexity_score}/100</Badge>
                  </div>
                  <Progress value={analysis.complexity_score} className="h-3" />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Efficiency</span>
                    <Badge className="bg-blue-600">{analysis.efficiency_score}/100</Badge>
                  </div>
                  <Progress value={analysis.efficiency_score} className="h-3" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Detailed Analysis */}
          <Card>
            <CardContent className="pt-6">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid grid-cols-4 mb-4">
                  <TabsTrigger value="insights">Insights</TabsTrigger>
                  <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
                  <TabsTrigger value="risks">Risks</TabsTrigger>
                  <TabsTrigger value="swot">SWOT</TabsTrigger>
                </TabsList>

                <TabsContent value="insights" className="space-y-3">
                  {analysis.insights?.map((insight, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border-2 border-blue-200"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-blue-600" />
                          <h4 className="font-semibold text-blue-900">{insight.title}</h4>
                        </div>
                        <div className="flex gap-2">
                          <Badge className="bg-blue-600">{insight.impact}</Badge>
                          <Badge variant="outline">{Math.round(insight.confidence * 100)}%</Badge>
                        </div>
                      </div>
                      <p className="text-sm text-slate-700">{insight.description}</p>
                    </motion.div>
                  ))}
                </TabsContent>

                <TabsContent value="recommendations" className="space-y-3">
                  {analysis.recommendations?.sort((a, b) => b.impact_score - a.impact_score).map((rec, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border-2 border-green-200"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-green-600" />
                          <h4 className="font-semibold text-green-900">{rec.title}</h4>
                        </div>
                        <div className="flex gap-2">
                          <Badge className={
                            rec.priority === 'high' ? 'bg-red-600' :
                            rec.priority === 'medium' ? 'bg-yellow-600' :
                            'bg-green-600'
                          }>
                            {rec.priority}
                          </Badge>
                          <Badge variant="outline">{rec.effort}</Badge>
                        </div>
                      </div>
                      <p className="text-sm text-slate-700 mb-2">{rec.description}</p>
                      <Progress value={rec.impact_score * 100} className="h-2" />
                    </motion.div>
                  ))}
                </TabsContent>

                <TabsContent value="risks" className="space-y-3">
                  {analysis.risks?.map((risk, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="p-4 bg-gradient-to-r from-red-50 to-orange-50 rounded-lg border-2 border-red-200"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5 text-red-600" />
                          <h4 className="font-semibold text-red-900">{risk.risk}</h4>
                        </div>
                        <Badge className={
                          risk.severity === 'critical' ? 'bg-red-600' :
                          risk.severity === 'high' ? 'bg-orange-600' :
                          'bg-yellow-600'
                        }>
                          {risk.severity}
                        </Badge>
                      </div>
                      <div className="p-3 bg-white rounded border">
                        <p className="text-xs text-slate-600">
                          <strong>Mitigation:</strong> {risk.mitigation}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </TabsContent>

                <TabsContent value="swot" className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200">
                      <h4 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        Strengths
                      </h4>
                      <ul className="space-y-2">
                        {analysis.strengths?.map((str, i) => (
                          <li key={i} className="text-sm text-slate-700">• {str}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 bg-red-50 rounded-lg border-2 border-red-200">
                      <h4 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Weaknesses
                      </h4>
                      <ul className="space-y-2">
                        {analysis.weaknesses?.map((weak, i) => (
                          <li key={i} className="text-sm text-slate-700">• {weak}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                      <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                        <Lightbulb className="w-4 h-4" />
                        Opportunities
                      </h4>
                      <ul className="space-y-2">
                        {analysis.opportunities?.map((opp, i) => (
                          <li key={i} className="text-sm text-slate-700">• {opp}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 bg-orange-50 rounded-lg border-2 border-orange-200">
                      <h4 className="font-semibold text-orange-900 mb-3 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        Threats (from Risks)
                      </h4>
                      <ul className="space-y-2">
                        {analysis.risks?.slice(0, 5).map((risk, i) => (
                          <li key={i} className="text-sm text-slate-700">• {risk.risk}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border-2 border-indigo-300">
                    <h4 className="font-semibold text-indigo-900 mb-3">📋 Next Steps</h4>
                    <ol className="space-y-2">
                      {analysis.next_steps?.map((step, i) => (
                        <li key={i} className="text-sm text-slate-700">
                          <strong>{i + 1}.</strong> {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}