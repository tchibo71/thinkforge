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
import { Sparkles, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function BulkGenerateLegalDialog({ jurisdiction, state, onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLevel, setCurrentLevel] = useState("");
  const [generatedCount, setGeneratedCount] = useState(0);
  const [errors, setErrors] = useState([]);
  const queryClient = useQueryClient();

  const targetCounts = { beginner: 5, intermediate: 5, advanced: 5, expert: 5 };
  const totalTarget = 20;

  const topics = [
    'Contract disputes', 'Negligence claims', 'Property rights',
    'Estate planning', 'Business formation', 'Employment law',
    'Personal injury', 'Real estate transactions', 'Liability issues',
    'Civil procedure', 'Evidence rules', 'Constitutional rights'
  ];

  const generateExercises = async () => {
    setIsGenerating(true);
    setProgress(10);
    setGeneratedCount(0);
    setErrors([]);

    try {
      const jurisdictionContext = jurisdiction === 'federal' ? 'US Federal law' : `${state} state law`;

      // Generate all 4 levels in parallel for speed
      setProgress(20);
      const generateLevel = async (level, count) => {
        const prompt = `Generate ${count} ${level}-level legal exercises for ${jurisdictionContext}.

SAFETY: Focus on legal ANALYSIS. Contracts, torts, constitutional law, civil procedure.

Return JSON:
[
  {
    "title": "...",
    "content": "...",
    "question": "...",
    "sample_answer": "...",
    "key_points": ["..."],
    "federal_code_references": ["..."]
  }
]`;

        const result = await base44.integrations.Core.InvokeLLM({
          prompt,
          response_json_schema: {
            type: "object",
            properties: {
              exercises: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    content: { type: "string" },
                    question: { type: "string" },
                    sample_answer: { type: "string" },
                    key_points: { type: "array", items: { type: "string" } },
                    federal_code_references: { type: "array", items: { type: "string" } }
                  }
                }
              }
            }
          }
        });
        return (result.exercises || []).map(ex => ({ ...ex, level }));
      };

      const [beginnerEx, intermediateEx, advancedEx, expertEx] = await Promise.all([
        generateLevel('beginner', targetCounts.beginner),
        generateLevel('intermediate', targetCounts.intermediate),
        generateLevel('advanced', targetCounts.advanced),
        generateLevel('expert', targetCounts.expert)
      ]);

      setProgress(70);
      const exercises = [...beginnerEx, ...intermediateEx, ...advancedEx, ...expertEx];
      
      const exercisesToCreate = exercises.map(ex => ({
        title: ex.title,
        type: 'legal_reasoning',
        level: ex.level,
        content: ex.content,
        question: ex.question,
        sample_answer: ex.sample_answer || '',
        key_points: ex.key_points || [],
        federal_code_references: ex.federal_code_references || []
      }));

      setProgress(80);
      await base44.entities.Exercise.bulkCreate(exercisesToCreate);
      
      setGeneratedCount(exercises.length);
      setProgress(100);
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      await new Promise(resolve => setTimeout(resolve, 500));
      onClose();
    } catch (error) {
      console.error("Bulk generation error:", error);
      setErrors([error.message || "Generation failed"]);
      setIsGenerating(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={!isGenerating ? onClose : undefined}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="w-6 h-6 text-amber-600" />
            Bulk Generate Legal Exercises
          </DialogTitle>
          <DialogDescription>
            Generate {totalTarget} exercises for {jurisdiction === 'federal' ? 'US Federal Law' : `${state} state law`}
          </DialogDescription>
        </DialogHeader>

        {!isGenerating ? (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-6 rounded-lg border border-amber-200">
              <h3 className="font-semibold text-lg mb-4">Generation Plan:</h3>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(targetCounts).map(([level, count]) => (
                  <div key={level} className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <span className="capitalize font-medium">{level}</span>
                    <span className="text-amber-700 font-bold">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={generateExercises}
                className="flex-1 bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white"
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
                <Sparkles className="w-16 h-16 text-amber-600" />
              </motion.div>
              <h3 className="text-xl font-semibold mb-2">
                Generating all exercises...
              </h3>
              <p className="text-slate-600">
                Creating {totalTarget} exercises in one go
              </p>
            </div>

            <div className="space-y-2">
              <Progress value={progress} className="h-3" />
              <p className="text-sm text-center text-slate-600">
                {Math.round(progress)}% complete
              </p>
            </div>

            {errors.length > 0 && (
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {errors.map((error, i) => (
                  <div key={i} className="flex items-start gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}