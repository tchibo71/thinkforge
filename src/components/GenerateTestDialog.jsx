import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles } from "lucide-react";

export default function GenerateTestDialog({ type, onClose }) {
  const [level, setLevel] = useState("beginner");
  const [questionCount, setQuestionCount] = useState(60);
  const [timeLimit, setTimeLimit] = useState(90);
  const [isGenerating, setIsGenerating] = useState(false);
  const queryClient = useQueryClient();

  const generateTest = async () => {
    setIsGenerating(true);
    try {
      const typeLabel = type === 'scenario_analysis' ? 'Scenario Analysis' :
                       type === 'logic_rules' ? 'Logic Rules' :
                       'Legal Reasoning';

      const levelGuidance = {
        beginner: 'fundamental concepts and basic application',
        intermediate: 'moderate complexity requiring deeper analysis',
        advanced: 'complex scenarios requiring sophisticated thinking',
        expert: 'expert-level questions with maximum complexity'
      };

      const questionTypes = [
        { type: 'multiple_choice', count: Math.floor(questionCount * 0.5) },
        { type: 'true_false', count: Math.floor(questionCount * 0.3) },
        { type: 'essay', count: Math.floor(questionCount * 0.2) }
      ];

      const totalQuestions = questionTypes.reduce((sum, qt) => sum + qt.count, 0);
      const questions = [];

      for (const qt of questionTypes) {
        const batches = Math.ceil(qt.count / 10);
        
        for (let batch = 0; batch < batches; batch++) {
          const batchSize = Math.min(10, qt.count - (batch * 10));
          
          const prompt = `Generate ${batchSize} ${qt.type.replace('_', ' ')} questions for a ${level}-level ${typeLabel} test.

Level Guidance: ${levelGuidance[level]}

Question Requirements:
- Each question should test critical thinking and ${typeLabel.toLowerCase()} skills
- Questions should be unique and cover different aspects
- ${qt.type === 'multiple_choice' ? 'Provide 4 options (A, B, C, D) with one correct answer' : 
   qt.type === 'true_false' ? 'Create statements that can be definitively true or false' :
   'Create open-ended questions requiring detailed analysis'}
- Include comprehensive explanations for all answers
- Points: ${qt.type === 'essay' ? '10 points (partial credit possible)' : '1 point (no partial credit)'}

Return as JSON array:
[
  {
    "question_text": "...",
    "options": ${qt.type === 'multiple_choice' ? '["A) ...", "B) ...", "C) ...", "D) ..."]' : 
               qt.type === 'true_false' ? '["True", "False"]' : '[]'},
    "correct_answer": "...",
    "explanation": "... (detailed explanation of why the answer is correct and why wrong answers are wrong)",
    "points": ${qt.type === 'essay' ? 10 : 1}
  }
]`;

          const generated = await base44.integrations.Core.InvokeLLM({
            prompt,
            response_json_schema: {
              type: "object",
              properties: {
                questions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      question_text: { type: "string" },
                      options: { type: "array", items: { type: "string" } },
                      correct_answer: { type: "string" },
                      explanation: { type: "string" },
                      points: { type: "number" }
                    }
                  }
                }
              }
            }
          });

          const batchQuestions = generated.questions.map(q => ({
            ...q,
            question_type: qt.type
          }));

          questions.push(...batchQuestions);
        }
      }

      const totalPoints = questions.reduce((sum, q) => sum + q.points, 0);

      await base44.entities.Test.create({
        title: `${typeLabel} - ${level.charAt(0).toUpperCase() + level.slice(1)} Level Exam`,
        type,
        level,
        questions,
        total_points: totalPoints,
        time_limit: timeLimit
      });

      queryClient.invalidateQueries({ queryKey: ['tests'] });
      onClose();
    } catch (error) {
      console.error("Error generating test:", error);
    }
    setIsGenerating(false);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Generate Test
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="level">Difficulty Level</Label>
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
                <SelectItem value="expert">Expert</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="questionCount">Number of Questions (50-100)</Label>
            <Input
              id="questionCount"
              type="number"
              min="50"
              max="100"
              value={questionCount}
              onChange={(e) => setQuestionCount(Math.min(100, Math.max(50, parseInt(e.target.value) || 50)))}
              className="mt-2"
            />
            <p className="text-xs text-slate-500 mt-1">
              Approx. 50% multiple choice, 30% true/false, 20% essay
            </p>
          </div>

          <div>
            <Label htmlFor="timeLimit">Time Limit (minutes)</Label>
            <Input
              id="timeLimit"
              type="number"
              min="30"
              max="180"
              value={timeLimit}
              onChange={(e) => setTimeLimit(parseInt(e.target.value) || 90)}
              className="mt-2"
            />
          </div>

          <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-200 text-sm">
            <p className="font-medium mb-1">Test Configuration:</p>
            <p>• Level: {level}</p>
            <p>• Questions: {questionCount}</p>
            <p>• Time: {timeLimit} minutes</p>
            <p>• Points: ~{Math.floor(questionCount * 0.7) + Math.floor(questionCount * 0.2) * 10} total</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={generateTest}
            disabled={isGenerating}
            className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Test
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}