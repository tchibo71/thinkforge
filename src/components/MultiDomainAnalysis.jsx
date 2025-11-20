import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Brain, Heart, TrendingUp, Scale, Loader2, Lock } from "lucide-react";
import { motion } from "framer-motion";

const lenses = [
  {
    id: "logical",
    name: "Logical Analysis",
    icon: Brain,
    color: "from-blue-500 to-cyan-600",
    description: "Pure reasoning rules and logical structures"
  },
  {
    id: "ethical",
    name: "Ethical Analysis",
    icon: Heart,
    color: "from-purple-500 to-pink-600",
    description: "Moral frameworks: Utilitarian, Deontological, Virtue Ethics"
  },
  {
    id: "strategic",
    name: "Strategic Analysis",
    icon: TrendingUp,
    color: "from-green-500 to-emerald-600",
    description: "Decision theory and cost-benefit analysis"
  },
  {
    id: "legal",
    name: "Legal Analysis",
    icon: Scale,
    color: "from-amber-600 to-orange-700",
    description: "IRAC structure and legal reasoning"
  }
];

export default function MultiDomainAnalysis({ exercise, userAnswer, hasAccess, onUpgrade }) {
  const [analyses, setAnalyses] = useState({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentLens, setCurrentLens] = useState("logical");

  const analyzeAllLenses = async () => {
    if (!hasAccess) {
      onUpgrade?.();
      return;
    }

    setIsAnalyzing(true);
    const results = {};

    try {
      // Analyze through all lenses simultaneously
      const promises = lenses.map(async (lens) => {
        const prompt = `You are an expert analyst evaluating reasoning through the ${lens.name} lens.

Exercise: ${exercise.title}
Scenario: ${exercise.content}
Question: ${exercise.question}
User's Answer: ${userAnswer}

Analyze this answer specifically from the ${lens.name} perspective:

${lens.id === 'logical' ? `
- Identify logical structure (premises, conclusions)
- Check for valid reasoning chains
- Note any logical fallacies
- Assess argument coherence
` : ''}

${lens.id === 'ethical' ? `
- Apply Utilitarian framework (greatest good)
- Apply Deontological framework (duty/rules)
- Apply Virtue Ethics (character/virtues)
- Identify moral tradeoffs and values
- Assess ethical consistency
` : ''}

${lens.id === 'strategic' ? `
- Evaluate decision quality
- Assess risk vs. benefit
- Identify opportunity costs
- Consider alternative strategies
- Analyze long-term vs. short-term thinking
` : ''}

${lens.id === 'legal' ? `
- Check IRAC structure (Issue, Rule, Application, Conclusion)
- Evaluate legal reasoning quality
- Assess application of rules to facts
- Note missing legal elements
` : ''}

Provide a comprehensive analysis (200-300 words) from this lens only.
Score the reasoning quality from 0-100 for this specific lens.

Return JSON:
{
  "analysis": "<detailed analysis from this lens>",
  "score": <0-100>,
  "strengths": ["<strength 1>", "<strength 2>"],
  "improvements": ["<improvement 1>", "<improvement 2>"]
}`;

        const response = await base44.integrations.Core.InvokeLLM({
          prompt,
          response_json_schema: {
            type: "object",
            properties: {
              analysis: { type: "string" },
              score: { type: "number" },
              strengths: { type: "array", items: { type: "string" } },
              improvements: { type: "array", items: { type: "string" } }
            }
          }
        });

        return { [lens.id]: response };
      });

      const allResults = await Promise.all(promises);
      allResults.forEach(result => Object.assign(results, result));
      
      setAnalyses(results);
    } catch (error) {
      console.error("Error analyzing lenses:", error);
    }
    setIsAnalyzing(false);
  };

  const currentAnalysis = analyses[currentLens];
  const currentLensInfo = lenses.find(l => l.id === currentLens);
  const Icon = currentLensInfo?.icon || Brain;

  return (
    <Card className="border-2 border-purple-300 bg-gradient-to-br from-purple-50 to-blue-50">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-600" />
            Multi-Domain Reasoning Analysis
          </div>
          {!hasAccess && (
            <Badge className="bg-amber-500 text-white">
              Premium Feature
            </Badge>
          )}
        </CardTitle>
        <p className="text-sm text-slate-600">
          View your reasoning through multiple analytical lenses
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {Object.keys(analyses).length === 0 ? (
          <div className="text-center py-8">
            {!hasAccess ? (
              <div className="flex flex-col items-center gap-4">
                <Lock className="w-12 h-12 text-slate-300" />
                <p className="text-slate-600">
                  Unlock multi-domain analysis with a premium subscription
                </p>
                <Button onClick={onUpgrade} className="bg-purple-600 text-white">
                  Upgrade Now
                </Button>
              </div>
            ) : (
              <>
                <p className="text-slate-600 mb-4">
                  Analyze your reasoning from logical, ethical, strategic, and legal perspectives
                </p>
                <Button
                  onClick={analyzeAllLenses}
                  disabled={isAnalyzing}
                  className="bg-gradient-to-r from-purple-500 to-blue-600 text-white"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing All Lenses...
                    </>
                  ) : (
                    "Analyze Through All Lenses"
                  )}
                </Button>
              </>
            )}
          </div>
        ) : (
          <>
            <Tabs value={currentLens} onValueChange={setCurrentLens}>
              <TabsList className="grid grid-cols-4 w-full">
                {lenses.map(lens => (
                  <TabsTrigger key={lens.id} value={lens.id}>
                    {lens.name.split(' ')[0]}
                  </TabsTrigger>
                ))}
              </TabsList>

              {lenses.map(lens => (
                <TabsContent key={lens.id} value={lens.id} className="space-y-4">
                  {currentAnalysis && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <div className={`bg-gradient-to-r ${lens.color} text-white p-4 rounded-lg mb-4`}>
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-bold flex items-center gap-2">
                            <Icon className="w-5 h-5" />
                            {lens.name}
                          </h3>
                          <Badge className="bg-white/20 text-white text-lg px-3 py-1">
                            Score: {currentAnalysis.score}/100
                          </Badge>
                        </div>
                        <p className="text-sm text-white/80 mt-1">{lens.description}</p>
                      </div>

                      <div className="bg-white p-4 rounded-lg border border-slate-200 mb-4">
                        <h4 className="font-semibold text-slate-900 mb-2">Analysis:</h4>
                        <p className="text-slate-700 whitespace-pre-wrap">{currentAnalysis.analysis}</p>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <Card className="border-green-200 bg-green-50">
                          <CardHeader>
                            <CardTitle className="text-sm text-green-900">Strengths</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-2">
                              {currentAnalysis.strengths?.map((strength, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-green-800">
                                  <div className="w-1.5 h-1.5 bg-green-600 rounded-full mt-1.5" />
                                  {strength}
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>

                        <Card className="border-orange-200 bg-orange-50">
                          <CardHeader>
                            <CardTitle className="text-sm text-orange-900">Areas for Improvement</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-2">
                              {currentAnalysis.improvements?.map((improvement, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-orange-800">
                                  <div className="w-1.5 h-1.5 bg-orange-600 rounded-full mt-1.5" />
                                  {improvement}
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      </div>
                    </motion.div>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </>
        )}
      </CardContent>
    </Card>
  );
}