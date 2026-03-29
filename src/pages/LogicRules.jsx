import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Target, Sparkles, Zap, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";

import ExerciseCard from "../components/ExerciseCard";
import LogicExerciseModal from "../components/LogicExerciseModal";
import GenerateExerciseDialog from "../components/GenerateExerciseDialog";
import BulkGenerateDialog from "../components/BulkGenerateDialog";
import EditExerciseDialog from "../components/EditExerciseDialog";
import LogicSessionDialog from "../components/logic/LogicSessionDialog";

export default function LogicRules() {
  const [selectedLevel, setSelectedLevel] = useState("beginner");
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showBulkDialog, setShowBulkDialog] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [showAISession, setShowAISession] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ['exercises', 'logic_rules'],
    queryFn: () => base44.entities.Exercise.filter({ type: 'logic_rules' }),
  });

  const { data: progress = [] } = useQuery({
    queryKey: ['userProgress', user?.email],
    queryFn: () => user ? base44.entities.UserProgress.filter({ user_email: user.email }) : [],
    enabled: !!user,
  });

  const levelExercises = exercises.filter(e => e.level === selectedLevel);

  const getExerciseProgress = (exerciseId) => {
    return progress.find(p => p.exercise_id === exerciseId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50 p-4 md:p-8 pb-16">
      <div className="max-w-6xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg">
              <Target className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Logic Rules Application</h1>
              <p className="text-slate-600">Apply logical reasoning to real-world content</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-blue-600">{exercises.length}</p>
              <p className="text-sm text-slate-600">Total exercises</p>
            </div>
          </div>
        </motion.div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <Tabs value={selectedLevel} onValueChange={setSelectedLevel} className="w-full md:w-auto">
            <TabsList className="grid grid-cols-4 w-full md:w-auto bg-white shadow-md">
              <TabsTrigger value="beginner" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-400 data-[state=active]:to-emerald-500 data-[state=active]:text-white">
                Beginner
              </TabsTrigger>
              <TabsTrigger value="intermediate" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-400 data-[state=active]:to-cyan-500 data-[state=active]:text-white">
                Intermediate
              </TabsTrigger>
              <TabsTrigger value="advanced" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-400 data-[state=active]:to-pink-500 data-[state=active]:text-white">
                Advanced
              </TabsTrigger>
              <TabsTrigger value="expert" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-400 data-[state=active]:to-red-500 data-[state=active]:text-white">
                Expert
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex gap-2 w-full md:w-auto flex-wrap">
            <Button
              onClick={() => setShowAISession(true)}
              className="flex-1 md:flex-none bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-lg"
            >
              <Brain className="w-4 h-4 mr-2" />
              Start AI Session
            </Button>
            <Button 
              onClick={() => setShowBulkDialog(true)}
              variant="outline"
              className="flex-1 md:flex-none border-blue-300 text-blue-700 hover:bg-blue-50"
            >
              <Zap className="w-4 h-4 mr-2" />
              Bulk Generate
            </Button>
            <Button 
              onClick={() => setShowGenerateDialog(true)}
              className="flex-1 md:flex-none bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white shadow-lg"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Generate One
            </Button>
          </div>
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
            <Target className="w-16 h-16 mx-auto text-slate-300 mb-4" />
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
                className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate One Exercise
              </Button>
            </div>
          </motion.div>
        )}

        {selectedExercise && (
          <LogicExerciseModal
            exercise={selectedExercise}
            progress={getExerciseProgress(selectedExercise.id)}
            onClose={() => setSelectedExercise(null)}
            user={user}
          />
        )}

        {showGenerateDialog && (
          <GenerateExerciseDialog
            type="logic_rules"
            level={selectedLevel}
            onClose={() => setShowGenerateDialog(false)}
          />
        )}

        {showBulkDialog && (
          <BulkGenerateDialog
            type="logic_rules"
            onClose={() => setShowBulkDialog(false)}
          />
        )}

        {editingExercise && user?.role === 'admin' && (
          <EditExerciseDialog
            exercise={editingExercise}
            onClose={() => setEditingExercise(null)}
          />
        )}

        {showAISession && user && (
          <LogicSessionDialog
            user={user}
            initialLevel={selectedLevel}
            onClose={() => setShowAISession(false)}
          />
        )}
      </div>
    </div>
  );
}