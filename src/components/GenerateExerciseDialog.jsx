import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles } from "lucide-react";

export default function GenerateExerciseDialog({ type, level, onClose }) {
  const [topic, setTopic] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const queryClient = useQueryClient();

  const generateExercise = async () => {
    if (!topic.trim()) return;

    setIsGenerating(true);
    try {
      const typeDescription = type === 'scenario_analysis' 
        ? 'scenario analysis exercise where users analyze a complex situation and think through all the issues'
        : 'logic rules application exercise where users apply logical reasoning to statements or articles';

      const levelGuidance = {
        novice: 'very simple, single-variable situations with obvious considerations — suitable for someone brand new to critical thinking',
        beginner: 'simple, straightforward situations with clear variables',
        intermediate_low: 'moderately complex with some ambiguity and multiple factors',
        intermediate_advanced: 'complex with competing factors, multiple stakeholders, and nuanced tradeoffs',
        advanced: 'complex with significant ambiguity, multiple stakeholders, and competing interests',
        master: 'highly complex real-world scenarios with ethical dilemmas, incomplete information, and no clear right answer',
        grand_master: 'elite-level systemic complexity with cascading consequences, incomplete data, severe ethical tensions, and hidden second-order effects',
        // backward compat
        intermediate: 'moderately complex with some ambiguity and multiple factors',
        expert: 'highly complex real-world scenarios with ethical dilemmas, incomplete information, and no clear right answer'
      };

      const prompt = `Generate a ${level}-level ${typeDescription} about: ${topic}

CRITICAL CONTENT SAFETY RULES - YOU MUST FOLLOW THESE:
1. DO NOT create scenarios about planning, committing, or getting away with ANY illegal activities including but not limited to:
   - Theft, robbery, burglary, or any form of stealing
   - Fraud, scams, embezzlement, or financial crimes
   - Violence, murder, assault, or harm to people
   - Drug trafficking or illegal substance distribution
   - Hacking, cybercrime, or unauthorized access
   - Tax evasion or other financial fraud
   - Any form of abuse or exploitation

2. DO NOT provide step-by-step instructions for illegal actions
3. DO NOT frame illegal activities as acceptable or justified
4. ACCEPTABLE scenarios may involve:
   - Ethical dilemmas in business, medicine, education, or policy
   - Analysis of systems, regulations, or social issues
   - Historical or hypothetical situations for critical analysis
   - Professional decision-making scenarios
   - Public policy debates and tradeoffs

If the topic requested could lead to illegal activity content, reframe it to focus on legal, ethical analysis instead.

Level Guidance: ${levelGuidance[level]}

Create an exercise with:
1. A compelling title
2. Detailed content/scenario (3-5 paragraphs for scenarios, 2-3 paragraphs for logic exercises)
3. A thoughtful question that challenges critical thinking
4. A sample high-quality answer
5. 3-5 key points that a good answer should cover

Return as JSON with this structure:
{
  "title": "...",
  "content": "...",
  "question": "...",
  "sample_answer": "...",
  "key_points": ["...", "...", "..."]
}`;

      const generated = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            content: { type: "string" },
            question: { type: "string" },
            sample_answer: { type: "string" },
            key_points: { 
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      await base44.entities.Exercise.create({
        title: generated.title,
        type,
        level,
        content: generated.content,
        question: generated.question,
        sample_answer: generated.sample_answer,
        key_points: generated.key_points
      });

      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      onClose();
    } catch (error) {
      console.error("Error generating exercise:", error);
    }
    setIsGenerating(false);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Generate New Exercise
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="topic">What topic would you like to practice?</Label>
            <Input
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Healthcare policy, Climate change, Business ethics..."
              className="mt-2"
            />
          </div>

          <div className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">
            <p className="font-medium mb-1">Exercise Details:</p>
            <p>• Type: {type === 'scenario_analysis' ? 'Scenario Analysis' : 'Logic Rules'}</p>
            <p>• Level: {level}</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={generateExercise}
            disabled={isGenerating || !topic.trim()}
            className="bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Exercise
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}