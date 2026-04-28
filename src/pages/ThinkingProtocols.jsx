import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Brain, Zap, Sparkles, Lock, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LEVELS, LEVEL_DISPLAY, LEVEL_BADGE_CLASS } from "@/lib/levels";
import ProtocolSessionModal from "@/components/protocols/ProtocolSessionModal";
import GenerateProtocolExerciseDialog from "@/components/protocols/GenerateProtocolExerciseDialog";

const LEVEL_TABS = [
  { value: "novice", gradient: "from-slate-400 to-slate-500" },
  { value: "beginner", gradient: "from-green-400 to-emerald-500" },
  { value: "intermediate_low", gradient: "from-blue-400 to-cyan-500" },
  { value: "intermediate_advanced", gradient: "from-cyan-500 to-teal-500" },
  { value: "advanced", gradient: "from-purple-400 to-pink-500" },
  { value: "master", gradient: "from-orange-400 to-red-500" },
  { value: "grand_master", gradient: "from-red-600 to-rose-800" },
];

function ExerciseCard({ exercise, onStart, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card
        className="cursor-pointer hover:shadow-xl transition-all duration-300 border-2 hover:border-purple-300 bg-white/80"
        onClick={onStart}
      >
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between mb-2">
            <Badge className={`${LEVEL_BADGE_CLASS[exercise.level] || "bg-slate-100 text-slate-700"} border`}>
              {LEVEL_DISPLAY[exercise.level]}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {exercise.protocol_type === "rudy" ? "Rudy Protocol" : "Gap Protocol"}
            </Badge>
          </div>
          <CardTitle className="text-base leading-snug">{exercise.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600 line-clamp-3">{exercise.scenario}</p>
          {exercise.domain && (
            <Badge variant="outline" className="mt-2 text-xs text-slate-500">{exercise.domain}</Badge>
          )}
          {exercise.is_timed && (
            <div className="flex items-center gap-1 mt-2 text-xs text-amber-600">
              <Zap className="w-3 h-3" />
              Timed — {exercise.step_time_seconds}s per step
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function ThinkingProtocols() {
  const [user, setUser] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState("novice");
  const [activeProtocol, setActiveProtocol] = useState("rudy");
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [showGenerate, setShowGenerate] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ["protocolExercises"],
    queryFn: () => base44.entities.ProtocolExercise.list("-created_date", 200),
    initialData: [],
  });

  const filtered = exercises.filter(
    e => e.level === selectedLevel && e.protocol_type === activeProtocol
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-cyan-50 p-4 md:p-8 pb-16">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
              <Brain className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Thinking Protocols</h1>
              <p className="text-slate-600">Make systems thinking automatic through deliberate practice</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-purple-600">{exercises.length}</p>
              <p className="text-sm text-slate-600">Total exercises</p>
            </div>
          </div>
        </motion.div>

        {/* Protocol tabs */}
        <Tabs value={activeProtocol} onValueChange={setActiveProtocol} className="mb-6">
          <TabsList className="grid w-full max-w-sm grid-cols-2">
            <TabsTrigger value="rudy">Rudy Protocol</TabsTrigger>
            <TabsTrigger value="gap">Gap Protocol</TabsTrigger>
          </TabsList>

          <TabsContent value="rudy" className="mt-3">
            <div className="bg-white/70 border border-purple-100 rounded-lg p-3 text-sm text-slate-600">
              <span className="font-semibold text-purple-700">5 steps:</span> Strip to function → Find twins → Find failure → Cross domain → Change action. Run on everything, every day.
            </div>
          </TabsContent>
          <TabsContent value="gap" className="mt-3">
            <div className="bg-white/70 border border-blue-100 rounded-lg p-3 text-sm text-slate-600">
              <span className="font-semibold text-blue-700">5 steps:</span> Name the category → 3 seed questions (purpose, I/O, failure) → Match to fastest intake channel. Use when you're stuck.
            </div>
          </TabsContent>
        </Tabs>

        {/* Level tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 flex-wrap mb-6">
          {LEVEL_TABS.map(({ value, gradient }) => {
            const active = selectedLevel === value;
            return (
              <button
                key={value}
                onClick={() => setSelectedLevel(value)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all border-2 ${
                  active
                    ? `bg-gradient-to-r ${gradient} text-white border-transparent shadow-md`
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                }`}
              >
                {LEVEL_DISPLAY[value]}
              </button>
            );
          })}
        </div>

        {/* Generate buttons (admin only) */}
        {user?.role === "admin" && (
          <div className="flex justify-end gap-2 mb-6">
            <Button
              onClick={() => setShowGenerate(true)}
              className="bg-gradient-to-r from-purple-500 to-blue-600 text-white shadow-lg"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Exercise
            </Button>
          </div>
        )}

        {/* Exercise grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 pb-80">
          {filtered.map((exercise, index) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              onStart={() => setSelectedExercise(exercise)}
              delay={index * 0.08}
            />
          ))}
        </div>

        {/* Empty state */}
        {filtered.length === 0 && !isLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <Brain className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <p className="text-slate-600 text-lg mb-2">No exercises yet for this level</p>
            <p className="text-slate-400 text-sm mb-6">
              {user?.role === "admin"
                ? "Generate one above, or use your own scenario."
                : "Check back soon — new exercises are being added."}
            </p>
            {user?.role === "admin" && (
              <Button
                onClick={() => setShowGenerate(true)}
                className="bg-gradient-to-r from-purple-500 to-blue-600 text-white"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Exercise
              </Button>
            )}
          </motion.div>
        )}
      </div>

      {/* Modals */}
      {selectedExercise && (
        <ProtocolSessionModal
          exercise={selectedExercise}
          onClose={() => setSelectedExercise(null)}
          user={user}
        />
      )}

      {showGenerate && (
        <GenerateProtocolExerciseDialog
          protocolType={activeProtocol}
          level={selectedLevel}
          onClose={() => setShowGenerate(false)}
        />
      )}
    </div>
  );
}