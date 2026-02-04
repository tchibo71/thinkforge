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
      console.log('[AIAnalyst] Starting analysis...');
      
      const inputs = project.raw_inputs || [];
      const relationships = project.relationships || [];
      const patterns = project.patterns || [];

      if (inputs.length === 0) {
        throw new Error('No inputs to analyze. Add facts first.');
      }

      console.log('[AIAnalyst] Inputs:', inputs.length, 'Relationships:', relationships.length);

      // COMPREHENSIVE SYSTEM ANALYSIS PROMPT
      const prompt = `You are an elite AI systems analyst. Perform COMPREHENSIVE analysis on this ${project.domain} system.

SYSTEM DATA:
- Total Facts: ${inputs.length}
- Relationships: ${relationships.length}
- Patterns Detected: ${patterns.length}
- Domain: ${project.domain}
- Difficulty: ${project.difficulty}

FACTS (${Math.min(inputs.length, 50)} shown):
${inputs.slice(0, 50).map((inp, i) => `[${i}] ${inp.content}${inp.classification ? ` [${inp.classification.primary_bucket}]` : ''}`).join('\n')}

RELATIONSHIPS (${Math.min(relationships.length, 30)} shown):
${relationships.slice(0, 30).map(r => `[${r.from_index}] --[${r.type}]--> [${r.to_index}] (${Math.round(r.confidence * 100)}%)`).join('\n')}

ANALYSIS REQUIREMENTS:

1. **Key Insights** (3-7): Discover NON-OBVIOUS patterns, contradictions, leverage points
   - Each must have: title, description, impact level (low/medium/high/critical), confidence (0-1)

2. **Strengths** (3-5): What works exceptionally well in this system

3. **Weaknesses** (3-5): Critical gaps, bottlenecks, or failure points

4. **Recommendations** (5-10): Actionable improvements
   - Each must have: title, description, priority (low/medium/high/critical), impact_score (0-1), effort (low/medium/high)
   - Sort by impact_score DESC

5. **Risks** (3-7): Potential failure modes
   - Each must have: risk description, severity (low/medium/high/critical), mitigation strategy

6. **Opportunities** (3-5): Unrealized potential or growth areas

7. **Scores** (0-100 integers):
   - system_health_score: Overall system quality and robustness
   - complexity_score: How complex/sophisticated the system is
   - efficiency_score: How well resources are utilized

8. **Next Steps** (3-7): Prioritized action roadmap

BE SPECIFIC. Use actual fact indices. Reference real relationships. Provide actionable insights.

Return ONLY valid JSON matching the schema.`;

      console.log('[AIAnalyst] Calling LLM...');

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            insights: {
              type: "array",
              minItems: 3,
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  impact: { 
                    type: "string",
                    enum: ["low", "medium", "high", "critical"]
                  },
                  confidence: { type: "number", minimum: 0, maximum: 1 }
                },
                required: ["title", "description", "impact", "confidence"]
              }
            },
            strengths: { 
              type: "array", 
              minItems: 3,
              items: { type: "string", minLength: 10 } 
            },
            weaknesses: { 
              type: "array", 
              minItems: 3,
              items: { type: "string", minLength: 10 } 
            },
            recommendations: {
              type: "array",
              minItems: 5,
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  priority: { 
                    type: "string",
                    enum: ["low", "medium", "high", "critical"]
                  },
                  impact_score: { type: "number", minimum: 0, maximum: 1 },
                  effort: { 
                    type: "string",
                    enum: ["low", "medium", "high"]
                  }
                },
                required: ["title", "description", "priority", "impact_score", "effort"]
              }
            },
            risks: {
              type: "array",
              minItems: 3,
              items: {
                type: "object",
                properties: {
                  risk: { type: "string" },
                  severity: { 
                    type: "string",
                    enum: ["low", "medium", "high", "critical"]
                  },
                  mitigation: { type: "string" }
                },
                required: ["risk", "severity", "mitigation"]
              }
            },
            opportunities: { 
              type: "array", 
              minItems: 3,
              items: { type: "string", minLength: 10 } 
            },
            system_health_score: { type: "integer", minimum: 0, maximum: 100 },
            complexity_score: { type: "integer", minimum: 0, maximum: 100 },
            efficiency_score: { type: "integer", minimum: 0, maximum: 100 },
            next_steps: { 
              type: "array", 
              minItems: 3,
              items: { type: "string", minLength: 10 } 
            }
          },
          required: [
            "insights", "strengths", "weaknesses", "recommendations",
            "risks", "opportunities", "system_health_score", 
            "complexity_score", "efficiency_score", "next_steps"
          ]
        }
      });

      console.log('[AIAnalyst] LLM response received:', response);

      // VALIDATION
      if (!response) {
        throw new Error('AI returned empty response');
      }

      if (!response.insights || response.insights.length === 0) {
        throw new Error('AI failed to generate insights');
      }

      console.log('[AIAnalyst] Updating project...');

      const updatedProject = await base44.entities.SystemsSynthesis.update(project.id, {
        ai_analysis: response,
        ai_analysis_metadata: {
          analyzed_at: new Date().toISOString(),
          inputs_count: inputs.length,
          relationships_count: relationships.length,
          patterns_count: patterns.length,
          analysis_version: (project.ai_analysis_metadata?.analysis_version || 0) + 1
        }
      });

      console.log('[AIAnalyst] SUCCESS - Analysis complete');

      return updatedProject;
    },
    onSuccess: (updatedProject) => {
      console.log('[AIAnalyst] onSuccess called');
      
      // AGGRESSIVE CACHE UPDATE
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      
      setIsAnalyzing(false);
    },
    onError: (error) => {
      console.error('[AIAnalyst] FATAL ERROR:', error);
      alert(`Analysis Failed: ${error.message || 'Unknown error'}`);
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
            onClick={() => {
              setIsAnalyzing(true);
              runAIAnalysisMutation.mutate();
            }}
            disabled={isAnalyzing || (project.raw_inputs || []).length === 0}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 h-12 text-base font-semibold"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Running Deep Analysis... (20-60 seconds)
              </>
            ) : (
              <>
                <Brain className="w-4 h-4 mr-2" />
                {analysis ? 'Re-run AI System Analysis' : 'Run AI System Analysis'}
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