import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, Clock, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Progress } from "@/components/ui/progress";

export default function PhaseExercise({ exercise, user, level, onPhaseComplete }) {
  const [currentPhase, setCurrentPhase] = useState(1);
  const [responses, setResponses] = useState({});
  const [currentResponse, setCurrentResponse] = useState({ reasoning: "", conclusion: "" });
  const [timeLeft, setTimeLeft] = useState(null);
  const [autoRevealActive, setAutoRevealActive] = useState(false);

  const { data: phases = [] } = useQuery({
    queryKey: ['exercisePhases', exercise.id],
    queryFn: () => base44.entities.ExercisePhase.filter({ exercise_id: exercise.id }),
    initialData: []
  });

  const sortedPhases = [...phases].sort((a, b) => a.phase_number - b.phase_number);
  const currentPhaseData = sortedPhases.find(p => p.phase_number === currentPhase);
  const totalPhases = sortedPhases.length;
  const isAdvancedLevel = level === "advanced" || level === "expert";

  // Timer for advanced/expert levels
  useEffect(() => {
    if (isAdvancedLevel && currentPhaseData?.timer_seconds && currentPhaseData.timer_seconds > 0) {
      setTimeLeft(currentPhaseData.timer_seconds);
      setAutoRevealActive(true);
    }
  }, [currentPhase, currentPhaseData, isAdvancedLevel]);

  useEffect(() => {
    if (timeLeft !== null && timeLeft > 0 && autoRevealActive) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && autoRevealActive) {
      handleNextPhase();
    }
  }, [timeLeft, autoRevealActive]);

  const handleNextPhase = async () => {
    if (!currentResponse.reasoning.trim()) {
      return;
    }

    // Save current phase response
    const previousResponse = responses[currentPhase - 1];
    const reasoningChanged = previousResponse && 
      previousResponse.conclusion !== currentResponse.conclusion;

    await base44.entities.PhaseResponse.create({
      user_email: user.email,
      exercise_id: exercise.id,
      phase_number: currentPhase,
      reasoning: currentResponse.reasoning,
      conclusion: currentResponse.conclusion,
      reasoning_changed: reasoningChanged,
      change_justification: reasoningChanged ? currentResponse.reasoning : null
    });

    setResponses({
      ...responses,
      [currentPhase]: currentResponse
    });

    if (currentPhase < totalPhases) {
      setCurrentPhase(currentPhase + 1);
      setCurrentResponse({ reasoning: "", conclusion: "" });
      setTimeLeft(null);
      setAutoRevealActive(false);
    } else {
      // Exercise complete
      onPhaseComplete?.(responses);
    }
  };

  const progress = (currentPhase / totalPhases) * 100;

  return (
    <div className="space-y-4">
      <Card className="border-2 border-blue-300 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Badge className="bg-blue-600 text-white">
                Phase {currentPhase} of {totalPhases}
              </Badge>
              {isAdvancedLevel && timeLeft !== null && (
                <Badge variant="outline" className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                </Badge>
              )}
            </div>
          </div>
          <Progress value={progress} className="h-2" />
        </CardContent>
      </Card>

      {/* Phase Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPhase}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
        >
          <Card className="border-2 border-purple-300">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Phase {currentPhase}
                {currentPhaseData?.critical_changes?.length > 0 && (
                  <Badge variant="outline" className="text-orange-600 border-orange-300">
                    <AlertCircle className="w-3 h-3 mr-1" />
                    New Information
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-lg">
                <p className="text-slate-800 whitespace-pre-wrap">{currentPhaseData?.content}</p>
              </div>

              {currentPhaseData?.critical_changes?.length > 0 && (
                <Card className="border-orange-300 bg-orange-50">
                  <CardHeader>
                    <CardTitle className="text-sm text-orange-900">Key Changes:</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1">
                      {currentPhaseData.critical_changes.map((change, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-orange-800">
                          <div className="w-1.5 h-1.5 bg-orange-600 rounded-full mt-1.5" />
                          {change}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Show previous phases if any */}
              {currentPhase > 1 && (
                <details className="bg-slate-100 p-3 rounded-lg">
                  <summary className="cursor-pointer text-sm font-medium text-slate-700">
                    View Your Previous Reasoning
                  </summary>
                  <div className="mt-3 space-y-2">
                    {Object.entries(responses).map(([phase, resp]) => (
                      <div key={phase} className="bg-white p-3 rounded border">
                        <p className="text-xs font-semibold text-slate-600 mb-1">Phase {phase}:</p>
                        <p className="text-sm text-slate-700">{resp.conclusion}</p>
                      </div>
                    ))}
                  </div>
                </details>
              )}

              <div>
                <label className="block font-semibold text-slate-900 mb-2">
                  Your Reasoning for This Phase:
                </label>
                <Textarea
                  value={currentResponse.reasoning}
                  onChange={(e) => setCurrentResponse({...currentResponse, reasoning: e.target.value})}
                  placeholder="Analyze the information available at this phase. What do you think? Why?"
                  className="min-h-[120px]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-900 mb-2">
                  Your Conclusion:
                </label>
                <Textarea
                  value={currentResponse.conclusion}
                  onChange={(e) => setCurrentResponse({...currentResponse, conclusion: e.target.value})}
                  placeholder="What is your conclusion based on current information?"
                  rows={3}
                />
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={handleNextPhase}
                  disabled={!currentResponse.reasoning.trim() || !currentResponse.conclusion.trim()}
                  className="bg-gradient-to-r from-purple-500 to-blue-600 text-white"
                >
                  {currentPhase < totalPhases ? (
                    <>
                      Next Phase
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </>
                  ) : (
                    "Complete Exercise"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}