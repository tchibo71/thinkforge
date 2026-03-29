import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Scale, Sparkles, Zap, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";

import ExerciseCard from "../components/ExerciseCard";
import LegalExerciseModal from "../components/LegalExerciseModal";
import GenerateLegalExerciseDialog from "../components/GenerateLegalExerciseDialog";
import BulkGenerateLegalDialog from "../components/BulkGenerateLegalDialog";
import EditExerciseDialog from "../components/EditExerciseDialog";

const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", 
  "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", 
  "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", 
  "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", 
  "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", 
  "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", 
  "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", 
  "Wisconsin", "Wyoming"
];

export default function LegalReasoning() {
  const [selectedLevel, setSelectedLevel] = useState("beginner");
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showBulkDialog, setShowBulkDialog] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [user, setUser] = useState(null);
  const [jurisdiction, setJurisdiction] = useState(() => {
    return localStorage.getItem('legal_jurisdiction') || 'federal';
  });
  const [selectedState, setSelectedState] = useState(() => {
    return localStorage.getItem('legal_selected_state') || 'California';
  });

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  useEffect(() => {
    localStorage.setItem('legal_jurisdiction', jurisdiction);
    if (jurisdiction === 'state') {
      localStorage.setItem('legal_selected_state', selectedState);
    }
  }, [jurisdiction, selectedState]);

  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ['exercises', 'legal_reasoning'],
    queryFn: () => base44.entities.Exercise.filter({ type: 'legal_reasoning' }),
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
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 p-4 md:p-8 pb-16">
      <div className="max-w-6xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-amber-600 to-orange-700 rounded-xl flex items-center justify-center shadow-lg">
              <Scale className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Legal Reasoning & Arguments</h1>
              <p className="text-slate-600">Master legal thinking with US Federal or State Law</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-amber-600">{exercises.length}</p>
              <p className="text-sm text-slate-600">Total exercises</p>
            </div>
          </div>
        </motion.div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg p-6 mb-8 border border-amber-200">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-slate-900">Legal Jurisdiction Settings</h3>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="jurisdiction" className="text-sm font-medium mb-2 block">Jurisdiction Type</Label>
              <Select value={jurisdiction} onValueChange={setJurisdiction}>
                <SelectTrigger id="jurisdiction" className="bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="federal">US Federal Law Only</SelectItem>
                  <SelectItem value="state">State-Specific Law</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {jurisdiction === 'state' && (
              <div>
                <Label htmlFor="state" className="text-sm font-medium mb-2 block">Select State</Label>
                <Select value={selectedState} onValueChange={setSelectedState}>
                  <SelectTrigger id="state" className="bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {US_STATES.map(state => (
                      <SelectItem key={state} value={state}>{state}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <p className="text-sm text-slate-600 mt-3">
            {jurisdiction === 'federal' 
              ? 'All generated exercises will focus on US Federal Code and federal case law.'
              : `All generated exercises will focus on ${selectedState} state law, statutes, and case precedent.`}
          </p>
        </div>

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

          <div className="flex gap-2 w-full md:w-auto">
            <Button 
              onClick={() => setShowBulkDialog(true)}
              variant="outline"
              className="flex-1 md:flex-none border-amber-300 text-amber-700 hover:bg-amber-50"
            >
              <Zap className="w-4 h-4 mr-2" />
              Bulk Generate
            </Button>
            <Button 
              onClick={() => setShowGenerateDialog(true)}
              className="flex-1 md:flex-none bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white shadow-lg"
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
              onEdit={setEditingExercise}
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
            <Scale className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <p className="text-slate-600 text-lg mb-4">No legal exercises yet for this level</p>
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
                className="bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate One Exercise
              </Button>
            </div>
          </motion.div>
        )}

        {selectedExercise && (
          <LegalExerciseModal
            exercise={selectedExercise}
            progress={getExerciseProgress(selectedExercise.id)}
            onClose={() => setSelectedExercise(null)}
            user={user}
          />
        )}

        {showGenerateDialog && (
          <GenerateLegalExerciseDialog
            level={selectedLevel}
            jurisdiction={jurisdiction}
            state={selectedState}
            onClose={() => setShowGenerateDialog(false)}
          />
        )}

        {showBulkDialog && (
          <BulkGenerateLegalDialog
            jurisdiction={jurisdiction}
            state={selectedState}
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