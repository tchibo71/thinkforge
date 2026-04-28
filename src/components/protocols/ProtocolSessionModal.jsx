import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import {
  Brain, Send, Loader2, CheckCircle2, XCircle, ArrowRight,
  Timer, RefreshCw, Trophy, AlertTriangle
} from "lucide-react";
import { LEVEL_DISPLAY, LEVEL_BADGE_CLASS } from "@/lib/levels";

const RUDY_STEPS = [
  { step: 1, label: "Strip it to function", prompt: 'Write one sentence: "This ___ [does what] to [what]." Strip it to its bare function — not what it\'s called, what it actually does.' },
  { step: 2, label: "Find the twins", prompt: "Name at least two systems from completely different domains that accomplish the same function. If you can only name one, your Step 1 is still too specific." },
  { step: 3, label: "Find the failure", prompt: 'If this system didn\'t exist, what would go wrong? Who gets hurt, what fails, what collapses? The answer is the mental model — the reason behind the rule.' },
  { step: 4, label: "Cross the domain", prompt: "Name one place outside this domain where the exact same principle applies. Take your Step 1 function and Step 3 failure mode somewhere else entirely." },
  { step: 5, label: "Change the action", prompt: "Name one specific thing you would do differently — or look for differently — because of what you just worked out. Understanding that produces no changed action is not yet understanding." }
];

const GAP_STEPS = [
  { step: 1, label: "Name the category", prompt: 'Say out loud: "I don\'t know what this does, but it seems to be a [physical / legal / financial / biological / social / mechanical] ___." What category does this belong to?' },
  { step: 2, label: "Seed question 1 — Purpose", prompt: '"What problem did this exist to solve?" Every system exists because something was going wrong without it. Find the original problem.' },
  { step: 3, label: "Seed question 2 — Inputs & outputs", prompt: '"What goes in and what comes out?" Even if you don\'t understand the mechanism, knowing inputs and outputs is enough to proceed.' },
  { step: 4, label: "Seed question 3 — Failure mode", prompt: '"What would break if this stopped working?" The failure mode reveals the function. What the system prevents is what the system is for.' },
  { step: 5, label: "Match to intake channel", prompt: 'Given the category you named in Step 1, what is the FASTEST source for this type of knowledge? (Video for physical/mechanical, reading for legal, conversation for financial, observation for social)' }
];

// Hard gate: advanced+ must score 60%+ to proceed. Soft gate: always proceeds.
const HARD_GATE_LEVELS = ["advanced", "master", "grand_master"];
const HARD_GATE_THRESHOLD = 60;

function StepTimer({ seconds, onExpire, active }) {
  const [remaining, setRemaining] = useState(seconds);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    setRemaining(seconds);
    intervalRef.current = setInterval(() => {
      setRemaining(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          onExpire();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [active, seconds]);

  if (!active) return null;
  const pct = (remaining / seconds) * 100;
  const color = pct > 50 ? "bg-green-500" : pct > 25 ? "bg-amber-500" : "bg-red-500";

  return (
    <div className="flex items-center gap-2 mb-3">
      <Timer className="w-4 h-4 text-slate-500" />
      <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
        <div className={`h-full transition-all duration-1000 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-sm font-mono font-bold ${remaining <= 15 ? "text-red-600" : "text-slate-600"}`}>
        {remaining}s
      </span>
    </div>
  );
}

export default function ProtocolSessionModal({ exercise, onClose, user }) {
  const steps = exercise.protocol_type === "rudy" ? RUDY_STEPS : GAP_STEPS;
  const level = exercise.level;
  const isHardGate = HARD_GATE_LEVELS.includes(level);
  const isTimed = exercise.is_timed;
  const stepSeconds = exercise.step_time_seconds || 120;

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [stepFeedback, setStepFeedback] = useState(null); // {score, feedback, passed}
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [finalScore, setFinalScore] = useState(null);
  const [stepResults, setStepResults] = useState([]);
  const [timerActive, setTimerActive] = useState(isTimed);
  const [timerExpired, setTimerExpired] = useState(false);
  const [revisionMode, setRevisionMode] = useState(false);
  const queryClient = useQueryClient();

  const currentStep = steps[currentStepIndex];
  const totalSteps = steps.length;

  const handleTimerExpire = () => {
    setTimerExpired(true);
    setTimerActive(false);
    // Auto-submit with whatever they have
    if (currentAnswer.trim()) {
      evaluateStep(currentAnswer, true);
    }
  };

  const evaluateStep = async (answerToEval = currentAnswer, autoSubmit = false) => {
    if (!answerToEval.trim()) return;
    setIsEvaluating(true);
    setTimerActive(false);

    const stepGuidance = exercise.step_guidance?.[currentStepIndex];
    const prompt = `You are evaluating a student's response to a specific step in the ${exercise.protocol_type === "rudy" ? "Rudy Protocol (systems thinking)" : "Gap Protocol (knowledge gap identification)"}.

Scenario they are analyzing:
"${exercise.scenario}"

Step ${currentStep.step}: ${currentStep.label}
Instruction: ${currentStep.prompt}

Student's answer: "${answerToEval}"

${stepGuidance?.sample_answer ? `Sample good answer: "${stepGuidance.sample_answer}"` : ""}
${stepGuidance?.key_points?.length ? `Key points to look for:\n${stepGuidance.key_points.map((p, i) => `${i+1}. ${p}`).join("\n")}` : ""}

Score this response from 0-100. Be strict but fair.
- 80-100: Clearly demonstrates the skill for this step
- 60-79: Adequate but could be more precise/insightful  
- 40-59: Shows attempt but misses the core point
- 0-39: Does not demonstrate the required thinking

Return JSON: { "score": number, "feedback": "2-3 sentences of specific, actionable feedback", "passed": boolean (true if score >= 60) }`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          score: { type: "number" },
          feedback: { type: "string" },
          passed: { type: "boolean" }
        }
      }
    });

    setStepFeedback(result);
    setIsEvaluating(false);
    setRevisionMode(isHardGate && !result.passed && !autoSubmit);
  };

  const handleNext = async () => {
    const result = { step: currentStep.step, answer: currentAnswer, ...stepFeedback };
    const newResults = [...stepResults, result];
    setStepResults(newResults);
    setAnswers(prev => ({ ...prev, [currentStep.step]: currentAnswer }));

    if (currentStepIndex + 1 >= totalSteps) {
      // Complete session
      const avgScore = Math.round(newResults.reduce((s, r) => s + r.score, 0) / newResults.length);
      setFinalScore(avgScore);
      setSessionComplete(true);

      await base44.entities.ProtocolSession.create({
        user_email: user.email,
        exercise_id: exercise.id,
        protocol_type: exercise.protocol_type,
        level: exercise.level,
        step_responses: newResults.map(r => ({
          step: r.step,
          user_answer: r.answer,
          ai_feedback: r.feedback,
          score: r.score,
          passed_gate: r.passed
        })),
        total_score: avgScore,
        completed: true,
        scenario_source: "library"
      });

      queryClient.invalidateQueries({ queryKey: ['protocolSessions'] });
    } else {
      setCurrentStepIndex(i => i + 1);
      setCurrentAnswer("");
      setStepFeedback(null);
      setRevisionMode(false);
      setTimerExpired(false);
      setTimerActive(isTimed);
    }
  };

  const handleRevise = () => {
    setStepFeedback(null);
    setRevisionMode(false);
    setTimerActive(false);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent
        className="max-w-2xl w-full flex flex-col p-0 sm:rounded-lg rounded-none"
        style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, transform: "none", maxWidth: "100vw", height: "100%", maxHeight: "100%" }}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4 shrink-0">
          <div className="flex items-center gap-3 mb-3">
            <Brain className="w-6 h-6 text-white" />
            <div className="flex-1">
              <h2 className="font-bold text-white text-lg">{exercise.title}</h2>
              <p className="text-white/70 text-xs">{exercise.protocol_type === "rudy" ? "Rudy Protocol" : "Gap Protocol"} · {LEVEL_DISPLAY[level]}</p>
            </div>
            <Badge className="bg-white/20 text-white border-0">
              Step {currentStepIndex + 1} / {totalSteps}
            </Badge>
          </div>
          {/* Progress bar */}
          <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-500"
              style={{ width: `${((currentStepIndex + (stepFeedback ? 1 : 0)) / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-32">
          {!sessionComplete ? (
            <>
              {/* Scenario */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Scenario</p>
                <p className="text-slate-700 text-sm leading-relaxed">{exercise.scenario}</p>
              </div>

              {/* Current step */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStepIndex}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-600 text-white text-sm font-bold flex items-center justify-center flex-shrink-0">
                      {currentStep.step}
                    </div>
                    <h3 className="font-bold text-slate-900">{currentStep.label}</h3>
                  </div>

                  <div className="bg-blue-50 p-3 rounded-lg border-l-4 border-blue-500">
                    <p className="text-blue-800 text-sm">{currentStep.prompt}</p>
                  </div>

                  {/* Timer */}
                  {timerActive && (
                    <StepTimer
                      seconds={stepSeconds}
                      onExpire={handleTimerExpire}
                      active={timerActive && !stepFeedback}
                    />
                  )}
                  {timerExpired && (
                    <div className="flex items-center gap-2 text-amber-700 bg-amber-50 p-2 rounded text-sm">
                      <AlertTriangle className="w-4 h-4" />
                      Time's up — auto-submitted.
                    </div>
                  )}

                  {/* Answer input */}
                  {!stepFeedback && (
                    <Textarea
                      value={currentAnswer}
                      onChange={e => setCurrentAnswer(e.target.value)}
                      placeholder="Write your answer here..."
                      className="min-h-[100px] max-h-[200px] text-base"
                    />
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Step feedback */}
              <AnimatePresence>
                {stepFeedback && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <Card className={stepFeedback.passed ? "border-2 border-green-400 bg-green-50" : "border-2 border-amber-400 bg-amber-50"}>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          {stepFeedback.passed ? (
                            <CheckCircle2 className="w-5 h-5 text-green-600" />
                          ) : (
                            <XCircle className="w-5 h-5 text-amber-600" />
                          )}
                          <span className={`font-bold ${stepFeedback.passed ? "text-green-800" : "text-amber-800"}`}>
                            {stepFeedback.score}/100 — {stepFeedback.passed ? "Good" : "Needs work"}
                          </span>
                        </div>
                        <div className="h-2 bg-white/60 rounded-full overflow-hidden mb-3">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${stepFeedback.score}%` }}
                            transition={{ duration: 0.6 }}
                            className={`h-full ${stepFeedback.passed ? "bg-green-500" : "bg-amber-500"}`}
                          />
                        </div>
                        <p className="text-sm text-slate-700">{stepFeedback.feedback}</p>
                        {revisionMode && (
                          <div className="mt-3 pt-3 border-t border-amber-200">
                            <p className="text-xs font-semibold text-amber-800 mb-2">
                              Hard gate: You need 60%+ to proceed. Revise your answer or continue anyway.
                            </p>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={handleRevise} className="border-amber-400 text-amber-700">
                                Revise Answer
                              </Button>
                              <Button size="sm" onClick={handleNext} className="bg-amber-500 hover:bg-amber-600 text-white">
                                Continue Anyway
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          ) : (
            /* Session complete */
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="text-center py-4">
                <Trophy className="w-14 h-14 mx-auto text-amber-500 mb-3" />
                <h2 className="text-2xl font-bold text-slate-900">Protocol Complete</h2>
                <p className="text-slate-500 mt-1">Overall score</p>
                <div className="text-5xl font-bold mt-2 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                  {finalScore}%
                </div>
              </div>

              <div className="space-y-3">
                {stepResults.map((r) => (
                  <div key={r.step} className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-slate-700">
                        Step {r.step}: {steps[r.step - 1]?.label}
                      </span>
                      <span className={`text-sm font-bold ${r.score >= 60 ? "text-green-600" : "text-red-500"}`}>
                        {r.score}/100
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 italic line-clamp-2">{r.feedback}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        <DialogFooter className="px-4 py-3 border-t border-slate-200 bg-white shrink-0">
          {!sessionComplete ? (
            <>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              {!stepFeedback ? (
                <Button
                  onClick={() => evaluateStep()}
                  disabled={!currentAnswer.trim() || isEvaluating}
                  className="bg-gradient-to-r from-purple-500 to-blue-600 text-white"
                >
                  {isEvaluating ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Evaluating...</>
                  ) : (
                    <><Send className="w-4 h-4 mr-2" />Submit Step</>
                  )}
                </Button>
              ) : !revisionMode ? (
                <Button
                  onClick={handleNext}
                  className="bg-gradient-to-r from-purple-500 to-blue-600 text-white"
                >
                  {currentStepIndex + 1 >= totalSteps ? (
                    <><Trophy className="w-4 h-4 mr-2" />Finish</>
                  ) : (
                    <><ArrowRight className="w-4 h-4 mr-2" />Next Step</>
                  )}
                </Button>
              ) : null}
            </>
          ) : (
            <>
              <Button variant="outline" onClick={onClose}>Close</Button>
              <Button onClick={onClose} className="bg-gradient-to-r from-purple-500 to-blue-600 text-white">
                <RefreshCw className="w-4 h-4 mr-2" />Try Another
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}