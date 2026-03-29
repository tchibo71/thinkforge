import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Brain, Sparkles, Zap, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

import ExerciseCard from "../components/ExerciseCard";
import ExerciseModal from "../components/ExerciseModal";
import GenerateExerciseDialog from "../components/GenerateExerciseDialog";
import BulkGenerateDialog from "../components/BulkGenerateDialog";
import EditExerciseDialog from "../components/EditExerciseDialog";
import { LEVELS, LEVEL_DISPLAY, LEVEL_GRADIENT, LEVEL_BADGE_CLASS, getLevelAliases } from "@/lib/levels";

const LEVEL_TABS = [
  { value: 'novice', gradient: 'from-slate-400 to-slate-500' },
  { value: 'beginner', gradient: 'from-green-400 to-emerald-500' },
  { value: 'intermediate_low', gradient: 'from-blue-400 to-cyan-500' },
  { value: 'intermediate_advanced', gradient: 'from-cyan-500 to-teal-500' },
  { value: 'advanced', gradient: 'from-purple-400 to-pink-500' },
  { value: 'master', gradient: 'from-orange-400 to-red-500' },
  { value: 'grand_master', gradient: 'from-red-600 to-rose-800' },
];

export default function ScenarioAnalysis() {
  const [selectedLevel, setSelectedLevel] = useState("novice");
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showBulkDialog, setShowBulkDialog] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ['exercises', 'scenario_analysis'],
    queryFn: () => base44.entities.Exercise.filter({ type: 'scenario_analysis' }),
  });

  const { data: skills = [] } = useQuery({
    queryKey: ['userSkills', user?.email, 'scenario_analysis'],
    queryFn: () => user ? base44.entities.UserSkills.filter({ user_email: user.email, exercise_type: 'scenario_analysis' }) : [],
    enabled: !!user,
    initialData: [],
  });

  const { data: progress = [] } = useQuery({
    queryKey: ['userProgress', user?.email],
    queryFn: () => user ? base44.entities.UserProgress.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const userSkill = skills[0];
  const userCurrentLevel = userSkill?.current_level || 'novice';
  const userLevelIndex = LEVELS.indexOf(userCurrentLevel);

  const isLevelUnlocked = (level) => {
    // novice and beginner always unlocked
    if (level === 'novice' || level === 'beginner') return true;
    const targetIndex = LEVELS.indexOf(level);
    return targetIndex <= userLevelIndex;
  };

  // Include alias levels (old named exercises show under correct tab)
  const levelExercises = exercises.filter(e => getLevelAliases(selectedLevel).includes(e.level));

  const getExerciseProgress = (exerciseId) => {
    return progress.find(p => p.exercise_id === exerciseId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-cyan-50 p-4 md:p-8 pb-16">
      <div className="max-w-6xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <Brain className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Scenario Analysis</h1>
              <p className="text-slate-600">Think critically through complex situations</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-purple-600">{exercises.length}</p>
              <p className="text-sm text-slate-600">Total scenarios</p>
            </div>
          </div>
        </motion.div>

        <div className="flex flex-col gap-4 mb-8">
          {/* Level tabs — scrollable row */}
          <div className="flex gap-2 overflow-x-auto pb-2 flex-wrap">
            {LEVEL_TABS.map(({ value, gradient }) => {
              const unlocked = isLevelUnlocked(value);
              const active = selectedLevel === value;
              return (
                <button
                  key={value}
                  onClick={() => unlocked && setSelectedLevel(value)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all border-2 ${
                    active
                      ? `bg-gradient-to-r ${gradient} text-white border-transparent shadow-md`
                      : unlocked
                      ? 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      : 'bg-slate-50 text-slate-400 border-slate-100 cursor-not-allowed'
                  }`}
                >
                  {!unlocked && <Lock className="w-3 h-3" />}
                  {LEVEL_DISPLAY[value]}
                </button>
              );
            })}
          </div>

          {/* Level progress note */}
          {user && userSkill && (
            <p className="text-xs text-slate-500">
              Your level: <span className="font-semibold text-purple-700">{LEVEL_DISPLAY[userCurrentLevel]}</span>
              {userLevelIndex < LEVELS.length - 1 && ` · ${5 - (userSkill.consecutive_high_scores || 0)} more 80%+ scores to advance`}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mb-6">

          <Button 
            onClick={() => setShowBulkDialog(true)}
            variant="outline"
            className="border-purple-300 text-purple-700 hover:bg-purple-50"
          >
            <Zap className="w-4 h-4 mr-2" />
            Bulk Generate
          </Button>
          <Button 
            onClick={() => setShowGenerateDialog(true)}
            className="bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white shadow-lg"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Generate One
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 pb-80">
          {levelExercises.map((exercise, index) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              progress={getExerciseProgress(exercise.id)}
              onClick={() => setSelectedExercise(exercise)}
              onEdit={user?.role === 'admin' ? setEditingExercise : undefined}
              delay={index * 0.1}
            />
          ))}
        </div>

        {levelExercises.length === 0 && !isLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <Brain className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <p className="text-slate-600 text-lg mb-4">No exercises yet for this level</p>
            <div className="flex gap-3 justify-center">
              <Button 
                onClick={() => setShowBulkDialog(true)}
                variant="outline"
              >
                <Zap className="w-4 h-4 mr-2" />
                Bulk Generate All Levels
              </Button>
              <Button 
                onClick={() => setShowGenerateDialog(true)}
                className="bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate One Exercise
              </Button>
            </div>
          </motion.div>
        )}

        {selectedExercise && (
          <ExerciseModal
            exercise={selectedExercise}
            progress={getExerciseProgress(selectedExercise.id)}
            onClose={() => setSelectedExercise(null)}
            user={user}
          />
        )}

        {showGenerateDialog && (
          <GenerateExerciseDialog
            type="scenario_analysis"
            level={selectedLevel}
            onClose={() => setShowGenerateDialog(false)}
          />
        )}

        {showBulkDialog && (
          <BulkGenerateDialog
            type="scenario_analysis"
            onClose={() => setShowBulkDialog(false)}
          />
        )}

        {editingExercise && (
          <EditExerciseDialog
            exercise={editingExercise}
            onClose={() => setEditingExercise(null)}
          />
        )}
      </div>
    </div>
  );
}