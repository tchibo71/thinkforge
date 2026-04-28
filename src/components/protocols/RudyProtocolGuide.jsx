import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronDown, ChevronUp, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";

const RUDY_STEPS = [
  {
    number: 1,
    label: "Strip it to function",
    prompt: 'Say it in one sentence: "This ___ converts / moves / separates / resolves / protects ___ into / from ___."',
    hint: "Not what it's called. Not how it works. What is it fundamentally accomplishing?"
  },
  {
    number: 2,
    label: "Find the twins",
    prompt: 'Name at least two other systems — in completely different domains — that accomplish the same function.',
    hint: "If you can't name two, your Step 1 answer is still too specific."
  },
  {
    number: 3,
    label: "Find the failure",
    prompt: 'Ask: "If this didn\'t exist, what would go wrong? Who gets hurt, what fails, what collapses?"',
    hint: "The failure mode reveals the function. What the system prevents is what the system is for."
  },
  {
    number: 4,
    label: "Cross the domain",
    prompt: 'Name one place outside this domain where the same principle applies.',
    hint: "Take your Step 1 function and Step 3 failure mode somewhere else entirely."
  },
  {
    number: 5,
    label: "Change the action",
    prompt: 'Name one specific thing you would do differently because of what you just worked out.',
    hint: "Understanding that produces no change in action is not yet understanding — it is familiarity."
  }
];

export default function RudyProtocolGuide({ open, onClose }) {
  const [expanded, setExpanded] = useState(null);

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 40 }}
        className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-white border-l border-slate-200 shadow-2xl z-50 flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-gradient-to-r from-purple-600 to-blue-600">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-white" />
            <h2 className="font-bold text-white text-lg">Rudy Protocol</h2>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-500 px-4 pt-3 pb-1">
          Apply each step to the exercise you're working on. Say them out loud.
        </p>

        {/* Steps */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {RUDY_STEPS.map((step) => (
            <div key={step.number} className="border border-slate-200 rounded-lg overflow-hidden">
              <button
                className="w-full flex items-center gap-3 p-3 text-left hover:bg-slate-50 transition-colors"
                onClick={() => setExpanded(expanded === step.number ? null : step.number)}
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-blue-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {step.number}
                </div>
                <span className="font-semibold text-slate-800 text-sm flex-1">{step.label}</span>
                {expanded === step.number ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
              <AnimatePresence>
                {expanded === step.number && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 space-y-2 bg-slate-50">
                      <p className="text-sm text-slate-700 font-medium pt-2">{step.prompt}</p>
                      <p className="text-xs text-slate-500 italic">{step.hint}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-100">
          <Button variant="outline" className="w-full" onClick={onClose}>
            Close Guide
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}