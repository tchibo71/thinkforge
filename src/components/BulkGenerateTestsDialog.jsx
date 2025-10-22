import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Sparkles, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function BulkGenerateTestsDialog({ type, onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLevel, setCurrentLevel] = useState("");
  const [generatedCount, setGeneratedCount] = useState(0);
  const [errors, setErrors] = useState([]);
  const queryClient = useQueryClient();

  const testsPerLevel = 2;
  const totalTests = 8;

  const generateTests = async () => {
    setIsGenerating(true);
    setProgress(0);
    setGeneratedCount(0);
    setErrors([]);
    let count = 0;

    try {
      const typeLabel = type === 'scenario_analysis' ? 'Scenario Analysis' :
                       type === 'logic_rules' ? 'Logic Rules' :
                       'Legal Reasoning';

      const levels = ['beginner', 'intermediate', 'advanced', 'expert'];

      for (const level of levels) {
        setCurrentLevel(level);

        for (let testNum = 1; testNum <= testsPerLevel; testNum++) {
          try {
            const questionCount = 50 + (testNum - 1) * 25;
            const timeLimit = 60 + (levels.indexOf(level) * 15) + ((testNum - 1) * 15);

            const levelGuidance = {
              beginner: 'fundamental concepts and basic application',
              intermediate: 'moderate complexity requiring deeper analysis',
              advanced: 'complex scenarios requiring sophisticated thinking',
              expert: 'expert-level questions with maximum complexity'
            };

            const mcCount = Math.floor(questionCount * 0.5);
            const tfCount = Math.floor(questionCount * 0.3);
            const essayCount = Math.floor(questionCount * 0.2);

            const prompt = `Generate a comprehensive ${level}-level ${typeLabel} test with exactly ${questionCount} questions.

Level Guidance: ${levelGuidance[level]}

Question Distribution:
- ${mcCount} multiple choice questions (1 point each, no partial credit)
- ${tfCount} true/false questions (1 point each, no partial credit)
- ${essayCount} essay questions (10 points each, partial credit allowed)

Requirements:
- Questions must test critical thinking and ${typeLabel.toLowerCase()} skills
- Each question should be unique and cover different aspects
- Multiple choice: Provide 4 options labeled A), B), C), D) with ONE correct answer
- True/False: Create clear statements that are definitively true or false
- Essay: Create open-ended questions requiring detailed analysis
- Include comprehensive explanations for ALL answers

Return as JSON with this EXACT structure:
{
  "questions": [
    {
      "question_type": "multiple_choice" | "true_false" | "essay",
      "question_text": "...",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."] or ["True", "False"] or [],
      "correct_answer": "...",
      "explanation": "...",
      "points": 1 or 10
    }
  ]
}`;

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
                        question_type: { type: "string" },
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

            const questions = generated.questions || [];
            const totalPoints = questions.reduce((sum, q) => sum + (q.points || 0), 0);

            await base44.entities.Test.create({
              title: `${typeLabel} - ${level.charAt(0).toUpperCase() + level.slice(1)} Level Exam ${testNum}`,
              type,
              level,
              questions,
              total_points: totalPoints,
              time_limit: timeLimit
            });

            count++;
            setGeneratedCount(count);
            setProgress((count / totalTests) * 100);

          } catch (error) {
            console.error(`Error generating test ${testNum} for ${level}:`, error);
            setErrors(prev => [...prev, `Failed to generate ${level} test ${testNum}: ${error.message}`]);
          }
        }
      }

      queryClient.invalidateQueries({ queryKey: ['tests'] });
      
      if (errors.length === 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        onClose();
      }

    } catch (error) {
      console.error("Error in bulk generation:", error);
      setErrors(prev => [...prev, `Critical error: ${error.message}`]);
    }
    
    setIsGenerating(false);
  };

  return (
    <Dialog open={true} onOpenChange={!isGenerating ? onClose : undefined}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="w-6 h-6 text-indigo-600" />
            Bulk Generate Tests
          </DialogTitle>
          <DialogDescription>
            This will generate {totalTests} comprehensive tests (2 per level) with 50-100 questions each.
            This may take several minutes.
          </DialogDescription>
        </DialogHeader>

        {!isGenerating ? (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-6 rounded-lg border border-indigo-200">
              <h3 className="font-semibold text-lg mb-4">Generation Plan:</h3>
              <div className="space-y-2 text-sm">
                <p>• Beginner: 2 tests (50-75 questions each)</p>
                <p>• Intermediate: 2 tests (50-75 questions each)</p>
                <p>• Advanced: 2 tests (50-75 questions each)</p>
                <p>• Expert: 2 tests (50-75 questions each)</p>
              </div>
              <div className="mt-4 pt-4 border-t border-indigo-200">
                <p className="text-sm text-slate-600">
                  Each test includes: ~50% multiple choice, ~30% true/false, ~20% essay questions
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={generateTests}
                className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Start Generation
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 py-4">
            <div className="text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-16 h-16 mx-auto mb-4"
              >
                <Sparkles className="w-16 h-16 text-indigo-600" />
              </motion.div>
              <h3 className="text-xl font-semibold mb-2">
                Generating {currentLevel} level tests...
              </h3>
              <p className="text-slate-600">
                {generatedCount} of {totalTests} tests created
              </p>
            </div>

            <div className="space-y-2">
              <Progress value={progress} className="h-3" />
              <p className="text-sm text-center text-slate-600">
                {Math.round(progress)}% complete
              </p>
            </div>

            {errors.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {errors.map((error, i) => (
                  <div key={i} className="flex items-start gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-sm text-slate-500 text-center">
              {errors.length > 0 ? 'Some tests failed. Check errors above.' : 'Please wait, this takes a few minutes...'}
            </p>

            {!isGenerating && errors.length > 0 && (
              <Button onClick={onClose} className="w-full">
                Close
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}