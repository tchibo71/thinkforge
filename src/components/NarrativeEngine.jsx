import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { BookOpen, GitBranch, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function NarrativeEngine({ exercise, user, onComplete }) {
  const [narrative, setNarrative] = useState(null);
  const [currentBranch, setCurrentBranch] = useState(0);
  const [decisions, setDecisions] = useState([]);
  const [reasoning, setReasoning] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const generateNarrative = async () => {
    setIsGenerating(true);
    try {
      const prompt = `Generate an immersive narrative scenario based on this exercise:

Title: ${exercise.title}
Content: ${exercise.content}
Question: ${exercise.question}
Level: ${exercise.level}

Create an interactive narrative with 4-5 decision points where the user must make choices that affect the outcome.

Each branch point should:
1. Present a realistic situation requiring judgment
2. Offer 2-3 meaningful choices
3. Have consequences that reveal reasoning quality
4. Build naturally from previous decisions

Return JSON:
{
  "narrative_intro": "<engaging story setup>",
  "branch_points": [
    {
      "situation": "<description of situation>",
      "choices": [
        {"option": "<choice text>", "reasoning_test": "<what this reveals about thinking>"},
        {"option": "<choice text>", "reasoning_test": "<what this reveals about thinking>"}
      ]
    }
  ],
  "conclusion_template": "<template for final outcome with {decision_summary} placeholder>"
}`;

      const generated = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            narrative_intro: { type: "string" },
            branch_points: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  situation: { type: "string" },
                  choices: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        option: { type: "string" },
                        reasoning_test: { type: "string" }
                      }
                    }
                  }
                }
              }
            },
            conclusion_template: { type: "string" }
          }
        }
      });

      setNarrative(generated);
    } catch (error) {
      console.error("Error generating narrative:", error);
    }
    setIsGenerating(false);
  };

  const handleChoice = async (choice) => {
    const newDecision = {
      branch_point: currentBranch,
      choice: choice.option,
      reasoning: reasoning
    };

    setDecisions([...decisions, newDecision]);
    setReasoning("");

    if (currentBranch < narrative.branch_points.length - 1) {
      setCurrentBranch(currentBranch + 1);
    } else {
      // Narrative complete - evaluate path
      await evaluateNarrativePath([...decisions, newDecision]);
    }
  };

  const evaluateNarrativePath = async (allDecisions) => {
    const prompt = `Evaluate the quality of decisions made in this narrative exercise:

Original Exercise: ${exercise.title}
Decisions Made:
${allDecisions.map((d, i) => `${i + 1}. ${d.choice}\n   Reasoning: ${d.reasoning}`).join('\n\n')}

Assess:
1. Overall decision quality (0-100)
2. Consistency of reasoning
3. Consideration of consequences
4. Critical thinking demonstrated

Provide final outcome narrative and evaluation.

Return JSON:
{
  "outcome_quality_score": <0-100>,
  "final_narrative": "<personalized conclusion based on their choices>",
  "evaluation": "<assessment of their decision-making and reasoning>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "improvements": ["<area 1>", "<area 2>"]
}`;

    const evaluation = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          outcome_quality_score: { type: "number" },
          final_narrative: { type: "string" },
          evaluation: { type: "string" },
          strengths: { type: "array", items: { type: "string" } },
          improvements: { type: "array", items: { type: "string" } }
        }
      }
    });

    await base44.entities.NarrativePath.create({
      user_email: user.email,
      exercise_id: exercise.id,
      decisions: allDecisions,
      final_outcome: evaluation.final_narrative,
      outcome_quality_score: evaluation.outcome_quality_score
    });

    onComplete?.(evaluation);
  };

  if (!narrative) {
    return (
      <Card className="border-2 border-purple-300">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-purple-600" />
            Narrative Immersion Mode
          </CardTitle>
          <p className="text-sm text-slate-600">
            Experience this scenario as an interactive story where your decisions matter
          </p>
        </CardHeader>
        <CardContent>
          <Button
            onClick={generateNarrative}
            disabled={isGenerating}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-600 text-white"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating Your Story...
              </>
            ) : (
              <>
                <BookOpen className="w-4 h-4 mr-2" />
                Begin Narrative Experience
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const currentBranchPoint = narrative.branch_points[currentBranch];

  return (
    <Card className="border-2 border-purple-300">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-purple-600" />
            Interactive Narrative
          </CardTitle>
          <Badge className="bg-purple-600 text-white">
            <GitBranch className="w-3 h-3 mr-1" />
            Decision {currentBranch + 1}/{narrative.branch_points.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {currentBranch === 0 && (
          <div className="bg-purple-50 p-4 rounded-lg border-2 border-purple-200 mb-4">
            <p className="text-slate-800 whitespace-pre-wrap">{narrative.narrative_intro}</p>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={currentBranch}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <p className="text-slate-800 font-medium">{currentBranchPoint.situation}</p>
              </CardContent>
            </Card>

            <div>
              <label className="block font-semibold text-slate-900 mb-2">
                Your Reasoning:
              </label>
              <Textarea
                value={reasoning}
                onChange={(e) => setReasoning(e.target.value)}
                placeholder="Explain your thinking before making a choice..."
                rows={3}
                className="mb-4"
              />
            </div>

            <div className="space-y-3">
              <p className="font-semibold text-slate-900">Choose your action:</p>
              {currentBranchPoint.choices.map((choice, index) => (
                <Button
                  key={index}
                  onClick={() => handleChoice(choice)}
                  disabled={!reasoning.trim()}
                  variant="outline"
                  className="w-full justify-start text-left h-auto py-4 hover:bg-purple-50 hover:border-purple-300"
                >
                  <div>
                    <Badge className="mb-2">Option {index + 1}</Badge>
                    <p className="text-slate-800">{choice.option}</p>
                  </div>
                </Button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        {decisions.length > 0 && (
          <details className="bg-slate-100 p-3 rounded-lg mt-4">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">
              Your Journey So Far ({decisions.length} decisions)
            </summary>
            <div className="mt-3 space-y-2">
              {decisions.map((decision, i) => (
                <div key={i} className="bg-white p-3 rounded border-l-4 border-purple-500">
                  <p className="text-xs font-semibold text-purple-600 mb-1">Decision {i + 1}:</p>
                  <p className="text-sm text-slate-800">{decision.choice}</p>
                </div>
              ))}
            </div>
          </details>
        )}
      </CardContent>
    </Card>
  );
}