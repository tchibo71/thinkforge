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
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Loader2, Sparkles, AlertCircle, Plus, Minus } from "lucide-react";
import { motion } from "framer-motion";
import { LEVEL_DISPLAY } from "@/lib/levels";

const ALL_LEVELS = [
  'novice',
  'beginner',
  'intermediate_low',
  'intermediate_advanced',
  'advanced',
  'master',
  'grand_master',
];

export default function BulkGenerateDialog({ type, onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedCount, setGeneratedCount] = useState(0);
  const [errors, setErrors] = useState([]);
  const [totalCount, setTotalCount] = useState(10);
  const [selectedLevels, setSelectedLevels] = useState([]);
  const queryClient = useQueryClient();

  const toggleLevel = (level) => {
    setSelectedLevels(prev =>
      prev.includes(level) ? prev.filter(l => l !== level) : [...prev, level]
    );
  };

  // Distribute total count as equally as possible across selected levels
  const getDistribution = () => {
    if (selectedLevels.length === 0) return {};
    const base = Math.floor(totalCount / selectedLevels.length);
    const remainder = totalCount % selectedLevels.length;
    const dist = {};
    selectedLevels.forEach((level, i) => {
      dist[level] = base + (i < remainder ? 1 : 0);
    });
    return dist;
  };

  const distribution = getDistribution();
  const totalTarget = Object.values(distribution).reduce((a, b) => a + b, 0);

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
  ];

  const levelGuidance = {
    novice: 'very simple, single-variable situations suitable for complete beginners',
    beginner: 'simple, straightforward situations with clear variables and obvious considerations',
    intermediate_low: 'moderately complex with some ambiguity, multiple factors, and competing interests',
    intermediate_advanced: 'complex with multiple stakeholders, nuanced tradeoffs, and competing values',
    advanced: 'complex with significant ambiguity, multiple stakeholders, ethical considerations, and systemic issues',
    master: 'highly complex real-world scenarios with ethical dilemmas, incomplete information, conflicting values, and no clear right answer',
    grand_master: 'elite-level systemic complexity: cascading consequences, hidden second-order effects, severe ethical tensions, incomplete data',
  };

  const generateExercises = async () => {
    setIsGenerating(true);
    setProgress(10);
    setGeneratedCount(0);
    setErrors([]);

    try {
      setProgress(20);
      const generateLevel = async (level, count) => {
        if (count === 0) return [];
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

      const results = await Promise.all(
        selectedLevels.map(level => generateLevel(level, distribution[level]))
      );

      setProgress(70);
      const exercises = results.flat();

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

  const levelColors = {
    novice: 'bg-green-100 text-green-800 border-green-300',
    beginner: 'bg-teal-100 text-teal-800 border-teal-300',
    intermediate_low: 'bg-blue-100 text-blue-800 border-blue-300',
    intermediate_advanced: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    advanced: 'bg-purple-100 text-purple-800 border-purple-300',
    master: 'bg-orange-100 text-orange-800 border-orange-300',
    grand_master: 'bg-red-100 text-red-800 border-red-300',
  };

  return (
    <Dialog open={true} onOpenChange={!isGenerating ? onClose : undefined}>
      <DialogContent className="max-w-2xl flex flex-col" style={{maxHeight: '85vh'}}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="w-6 h-6 text-purple-500" />
            Bulk Generate {type === 'scenario_analysis' ? 'Scenarios' : 'Logic Exercises'}
          </DialogTitle>
          <DialogDescription>
            Choose how many exercises to generate and which levels to target.
          </DialogDescription>
        </DialogHeader>

        {!isGenerating ? (
          <div className="flex flex-col flex-1 overflow-hidden">
          <div className="overflow-y-auto flex-1 space-y-6 pr-1">
            {/* Total count */}
            <div className="bg-slate-50 p-4 rounded-lg border">
              <label className="block font-semibold text-slate-800 mb-3">Total exercises to generate</label>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setTotalCount(c => Math.max(1, c - 1))}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={totalCount}
                  onChange={e => setTotalCount(Math.max(1, Math.min(50, parseInt(e.target.value) || 1)))}
                  className="w-20 text-center text-lg font-bold"
                  onFocus={e => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setTotalCount(c => Math.min(50, c + 1))}
                >
                  <Plus className="w-4 h-4" />
                </Button>
                <span className="text-sm text-slate-500">(max 50)</span>
              </div>
            </div>

            {/* Level selector */}
            <div className="bg-slate-50 p-4 rounded-lg border">
              <label className="block font-semibold text-slate-800 mb-3">Select levels <span className="text-slate-400 font-normal">(toggle to include)</span></label>
              <div className="flex flex-wrap gap-2">
                {ALL_LEVELS.map(level => {
                  const selected = selectedLevels.includes(level);
                  return (
                    <button
                      key={level}
                      onClick={() => toggleLevel(level)}
                      className={`px-3 py-1.5 rounded-full border text-sm font-medium transition-all ${
                        selected
                          ? levelColors[level] + ' ring-2 ring-offset-1 ring-current'
                          : 'bg-white text-slate-400 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {LEVEL_DISPLAY[level] || level}
                    </button>
                  );
                })}
              </div>
              {selectedLevels.length === 0 && (
                <p className="text-sm text-amber-600 mt-3">⚠ Select at least one level to continue.</p>
              )}
            </div>

            {/* Distribution preview */}
            {selectedLevels.length > 0 && (
              <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-4 rounded-lg border border-purple-200">
                <h3 className="font-semibold mb-3">Distribution preview:</h3>
                <div className="grid grid-cols-2 gap-2">
                  {selectedLevels.map(level => (
                    <div key={level} className="flex items-center justify-between p-2 bg-white rounded-lg">
                      <span className="text-sm font-medium">{LEVEL_DISPLAY[level] || level}</span>
                      <span className="text-purple-600 font-bold">{distribution[level]}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-purple-200 flex items-center justify-between">
                  <span className="font-semibold">Total:</span>
                  <span className="text-xl font-bold text-purple-600">{totalTarget} exercises</span>
                </div>
              </div>
            )}

          </div>
            <div className="flex gap-3 pt-4 border-t border-slate-200 mt-2 shrink-0">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button
                onClick={generateExercises}
                disabled={selectedLevels.length === 0}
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
              <h3 className="text-xl font-semibold mb-2">Generating exercises...</h3>
              <p className="text-slate-600">Creating {totalTarget} exercises across {selectedLevels.length} level{selectedLevels.length !== 1 ? 's' : ''}</p>
            </div>

            <div className="space-y-2">
              <Progress value={progress} className="h-3" />
              <p className="text-sm text-center text-slate-600">{Math.round(progress)}% complete</p>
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
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}