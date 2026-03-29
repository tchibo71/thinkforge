import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { LEVEL_DISPLAY } from "@/lib/levels";

export default function BulkGenerateDialog({ type, onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLevel, setCurrentLevel] = useState("");
  const [generatedCount, setGeneratedCount] = useState(0);
  const [errors, setErrors] = useState([]);
  const queryClient = useQueryClient();

  const targetCounts = {
    novice: 3,
    beginner: 5,
    intermediate_low: 5,
    intermediate_advanced: 5,
    advanced: 5,
    master: 3,
    grand_master: 2,
  };

  const totalTarget = Object.values(targetCounts).reduce((a, b) => a + b, 0);

  const topics = type === 'scenario_analysis' ? [
    'Healthcare policy and medical ethics',
    'Environmental sustainability and climate change',
    'Business ethics and corporate responsibility',
    'Education reform and policy',
    'Technology and privacy rights',
    'Criminal justice and legal system',
    'Economic policy and inequality',
    'International relations and diplomacy',
    'Social media and digital citizenship',
    'Urban planning and community development',
    'Scientific research ethics',
    'Workplace diversity and inclusion',
    'Public health and safety',
    'Immigration and border policy',
    'Energy policy and infrastructure',
    'Food systems and agriculture',
    'Transportation and mobility',
    'Housing and real estate',
    'Mental health services',
    'Arts funding and cultural policy',
    'Sports ethics and fairness',
    'Animal rights and welfare',
    'Space exploration and ethics',
    'Genetic engineering and bioethics',
    'Artificial intelligence governance'
  ] : [
    'Logical fallacies in political speeches',
    'Scientific reasoning and evidence evaluation',
    'Advertising and persuasion techniques',
    'News article analysis and bias detection',
    'Social media arguments and reasoning',
    'Statistical claims and interpretation',
    'Cause and effect reasoning',
    'Analogical reasoning',
    'Deductive and inductive arguments',
    'Ethical reasoning and moral arguments',
    'Legal reasoning and precedent',
    'Economic arguments and assumptions',
    'Historical reasoning and interpretation',
    'Philosophical arguments',
    'Conspiracy theories and critical analysis',
    'Expert testimony evaluation',
    'Definition and classification arguments',
    'Slippery slope arguments',
    'Appeals to authority and emotion',
    'Burden of proof and evidence standards'
  ];

  const generateExercises = async () => {
    setIsGenerating(true);
    setProgress(10);
    setGeneratedCount(0);
    setErrors([]);

    try {
      const levelGuidance = {
        novice: 'very simple, single-variable situations suitable for complete beginners',
        beginner: 'simple, straightforward situations with clear variables and obvious considerations',
        intermediate_low: 'moderately complex with some ambiguity, multiple factors, and competing interests',
        intermediate_advanced: 'complex with multiple stakeholders, nuanced tradeoffs, and competing values',
        advanced: 'complex with significant ambiguity, multiple stakeholders, ethical considerations, and systemic issues',
        master: 'highly complex real-world scenarios with ethical dilemmas, incomplete information, conflicting values, and no clear right answer',
        grand_master: 'elite-level systemic complexity: cascading consequences, hidden second-order effects, severe ethical tensions, incomplete data',
      };

      // Generate all 7 levels in parallel
      setProgress(20);
      const generateLevel = async (level, count) => {
        const prompt = `Generate ${count} ${level}-level ${type === 'scenario_analysis' ? 'scenario analysis' : 'logic rules'} exercises.

${levelGuidance[level]}

SAFETY: Focus on ethical dilemmas, policy analysis. NO illegal activity instructions.

Return JSON array:
[
  {
    "title": "...",
    "content": "...",
    "question": "...", 
    "sample_answer": "...",
    "key_points": ["..."]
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
                    key_points: { type: "array", items: { type: "string" } }
                  }
                }
              }
            }
          }
        });
        return (result.exercises || []).map(ex => ({ ...ex, level }));
      };

      const [noviceEx, beginnerEx, intLowEx, intAdvEx, advancedEx, masterEx, gmEx] = await Promise.all([
        generateLevel('novice', targetCounts.novice),
        generateLevel('beginner', targetCounts.beginner),
        generateLevel('intermediate_low', targetCounts.intermediate_low),
        generateLevel('intermediate_advanced', targetCounts.intermediate_advanced),
        generateLevel('advanced', targetCounts.advanced),
        generateLevel('master', targetCounts.master),
        generateLevel('grand_master', targetCounts.grand_master),
      ]);

      setProgress(70);
      const exercises = [...noviceEx, ...beginnerEx, ...intLowEx, ...intAdvEx, ...advancedEx, ...masterEx, ...gmEx];
      
      // Bulk create all exercises at once
      const exercisesToCreate = exercises.map(ex => ({
        title: ex.title,
        type,
        level: ex.level,
        content: ex.content,
        question: ex.question,
        sample_answer: ex.sample_answer,
        key_points: ex.key_points
      }));

      setProgress(80);
      await base44.entities.Exercise.bulkCreate(exercisesToCreate);
      
      setGeneratedCount(exercises.length);
      setProgress(100);
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      
      await new Promise(resolve => setTimeout(resolve, 500));
      onClose();
    } catch (error) {
      console.error("Error in bulk generation:", error);
      setErrors([error.message || "Generation failed"]);
      setIsGenerating(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={!isGenerating ? onClose : undefined}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="w-6 h-6 text-purple-500" />
            Bulk Generate {type === 'scenario_analysis' ? 'Scenarios' : 'Logic Exercises'}
          </DialogTitle>
          <DialogDescription>
            This will generate approximately {totalTarget} exercises across all 7 difficulty levels using AI.
            This may take several minutes.
          </DialogDescription>
        </DialogHeader>

        {!isGenerating ? (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-lg border border-purple-200">
              <h3 className="font-semibold text-lg mb-4">Generation Plan:</h3>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(targetCounts).map(([level, count]) => (
                  <div key={level} className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <span className="font-medium">{LEVEL_DISPLAY[level] || level}</span>
                    <span className="text-purple-600 font-bold">{count} exercises</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-purple-200">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Total:</span>
                  <span className="text-2xl font-bold text-purple-600">{totalTarget} exercises</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={generateExercises}
                className="flex-1 bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white"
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
                <Sparkles className="w-16 h-16 text-purple-500" />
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
              <div className="space-y-2">
                {errors.map((error, i) => (
                  <div key={i} className="flex items-start gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-sm text-slate-500 text-center">
              Optimized generation - completing in seconds...
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}