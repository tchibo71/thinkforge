import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, ArrowRight, BookOpen } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * Six guided scaffold steps for Novice level.
 * Each step is an active question the user must answer in writing.
 * Based on elaborative interrogation + retrieval practice research.
 */
const SCAFFOLD_STEPS = [
  {
    label: "Define Your Finish Line",
    prompt: 'Complete this sentence: "I am finished when ___." Write it out fully — if you can\'t finish it, you\'re not ready to start.',
    hint: "Be specific. What does a complete, correct answer look like?",
  },
  {
    label: "Brain Dump",
    prompt: "Write down everything you know that's relevant here — no order, no evaluation yet. Just get it all out.",
    hint: "Don't sequence yet. Quantity over quality at this stage.",
  },
  {
    label: "Sequence & Prerequisites",
    prompt: "What has to happen before anything else can happen here? List the prerequisite steps or conditions in order.",
    hint: "Ask yourself: what makes the first step possible?",
  },
  {
    label: "Risk & Consequences",
    prompt: "What could go wrong? What kills, injures, fails an inspection, or destroys value if you get this wrong?",
    hint: "Think about the worst realistic outcome at each stage.",
  },
  {
    label: "People, Systems & Coordination",
    prompt: "Who or what else is involved that you haven't mentioned yet? Where does this touch other people, systems, or moving parts?",
    hint: "Every action has ripples. Name the ripples.",
  },
  {
    label: "Completeness Check",
    prompt: "Go back to your finish-line sentence from Step 1. Can you check off every part of it now? What, if anything, is still missing?",
    hint: "If you can check every item in your done sentence, you're ready to write your answer.",
  },
];

/**
 * NoviceScaffold
 *
 * Renders the 6-step in-process guided scaffold inline within the exercise modal.
 * All 6 steps must have text before the answer box unlocks.
 * When unlocked, the answer box is pre-populated from the scaffold responses.
 *
 * Props:
 *   onAnswerReady(compiledAnswer: string) — called once all steps are filled and user clicks "Write My Answer"
 *   initialAnswer — if user has already gone through scaffold (allows re-edit)
 */
export default function NoviceScaffold({ onAnswerReady, initialAnswer }) {
  const [responses, setResponses] = useState(Array(6).fill(""));
  const [unlocked, setUnlocked] = useState(!!initialAnswer);
  const [activeStep, setActiveStep] = useState(0);

  const allFilled = responses.every((r) => r.trim().length > 0);

  const handleChange = (i, val) => {
    const next = [...responses];
    next[i] = val;
    setResponses(next);
  };

  const handleUnlock = () => {
    // Pre-populate answer from scaffold
    const compiled = SCAFFOLD_STEPS.map((step, i) => `**${step.label}:**\n${responses[i]}`).join("\n\n");
    setUnlocked(true);
    onAnswerReady(compiled);
  };

  if (unlocked) {
    // Once unlocked, show a compact completion banner
    return (
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-green-50 border border-green-300 rounded-lg p-3 flex items-center gap-3"
      >
        <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-green-900">Thinking scaffold complete</p>
          <p className="text-xs text-green-700 mt-0.5">Your answer box has been pre-filled with your thinking. Review and refine it below.</p>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="border border-indigo-200 rounded-xl bg-indigo-50/40 overflow-hidden">
      {/* Header */}
      <div className="bg-indigo-600 px-4 py-3 flex items-center gap-3">
        <BookOpen className="w-5 h-5 text-white flex-shrink-0" />
        <div>
          <p className="text-white font-semibold text-sm">Thinking Field Guide — Guided Scaffold</p>
          <p className="text-indigo-200 text-xs mt-0.5">Complete all 6 steps to unlock your answer box</p>
        </div>
        <Badge className="ml-auto bg-white/20 text-white text-xs border-0">
          {responses.filter((r) => r.trim()).length}/6
        </Badge>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-indigo-200">
        <motion.div
          className="h-full bg-indigo-500"
          animate={{ width: `${(responses.filter((r) => r.trim()).length / 6) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Steps */}
      <div className="p-4 space-y-3">
        {SCAFFOLD_STEPS.map((step, i) => {
          const isDone = responses[i].trim().length > 0;
          const isActive = activeStep === i;

          return (
            <div
              key={i}
              className={`rounded-lg border transition-all duration-200 ${
                isDone
                  ? "border-green-300 bg-green-50"
                  : isActive
                  ? "border-indigo-400 bg-white shadow-sm"
                  : "border-slate-200 bg-white/60"
              }`}
            >
              {/* Step header — always visible, clickable to expand */}
              <button
                className="w-full flex items-center gap-3 px-4 py-3 text-left"
                onClick={() => setActiveStep(isActive ? -1 : i)}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold transition-colors ${
                  isDone ? "bg-green-500 text-white" : isActive ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-500"
                }`}>
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                </div>
                <div className="flex-1">
                  <p className={`text-sm font-semibold ${isDone ? "text-green-800" : isActive ? "text-indigo-900" : "text-slate-600"}`}>
                    {step.label}
                  </p>
                  {isDone && !isActive && (
                    <p className="text-xs text-green-600 truncate mt-0.5">{responses[i]}</p>
                  )}
                </div>
                {isDone && !isActive && <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />}
              </button>

              {/* Expanded content */}
              <AnimatePresence>
                {isActive && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 space-y-2 border-t border-indigo-100 pt-3">
                      <p className="text-sm text-slate-700 font-medium">{step.prompt}</p>
                      <p className="text-xs text-slate-400 italic">{step.hint}</p>
                      <Textarea
                        autoFocus
                        value={responses[i]}
                        onChange={(e) => handleChange(i, e.target.value)}
                        placeholder="Write your response here..."
                        className="min-h-[80px] text-sm bg-white"
                      />
                      {responses[i].trim() && (
                        <Button
                          size="sm"
                          className="bg-indigo-600 hover:bg-indigo-700 text-white"
                          onClick={() => setActiveStep(i < 5 ? i + 1 : -1)}
                        >
                          {i < 5 ? (
                            <>Next Step <ArrowRight className="w-3 h-3 ml-1" /></>
                          ) : (
                            "Done with Steps"
                          )}
                        </Button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Unlock button */}
      <div className="px-4 pb-4">
        <Button
          onClick={handleUnlock}
          disabled={!allFilled}
          className={`w-full h-10 font-semibold transition-all ${
            allFilled
              ? "bg-green-600 hover:bg-green-700 text-white"
              : "bg-slate-200 text-slate-400 cursor-not-allowed"
          }`}
        >
          {allFilled ? (
            <>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              All Steps Complete — Unlock My Answer Box
            </>
          ) : (
            `Complete all steps (${responses.filter((r) => r.trim()).length}/6) to continue`
          )}
        </Button>
      </div>
    </div>
  );
}