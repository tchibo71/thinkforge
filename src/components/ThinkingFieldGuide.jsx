import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertTriangle, BookOpen, CheckCircle2, X } from "lucide-react";

const STEP1_ITEMS = [
  {
    number: 1,
    title: "Define out loud",
    text: '"I am finished when ___." Say it before you start anything. If you can\'t finish that sentence, you\'re not ready to start.',
  },
  {
    number: 2,
    title: "Brain dump everything relevant",
    text: "Say out loud every thing you know matters here — no order, no evaluation yet. Just get it all out. Don't sequence until the dump is done.",
  },
  {
    number: 3,
    title: "Talk, don't think silently",
    text: "Silent thinking loops. Talking out loud creates a record your brain can track. Even alone — say it out loud.",
  },
];

const SIX_QUESTIONS = [
  "What has to happen before anything else can happen here?",
  "What kills, injures, or financially destroys someone if I get this wrong?",
  "What fails the test, inspection, or review?",
  "What person, trade, system, or factor have I not mentioned yet?",
  "What are the coordination points — where does this touch something else?",
  "What is the very last thing that happens before this is truly done?",
];

const COMPLETENESS_CHECKS = [
  "Did I address what happens BEFORE anything starts?",
  "Did I address safety at every phase?",
  "Did I address every required checkpoint or hold point?",
  "Did I address every person, trade, or system involved?",
  "Did I address how the pieces coordinate with each other?",
  "Can I complete my 'done' sentence from Step 1?",
];

const EMERGENCY_RULES = [
  {
    trigger: "Spinning",
    action: 'Stop. Say out loud: "I am at ___, I need to get to ___. The next single step is ___." One step only.',
  },
  {
    trigger: "Overwhelmed",
    action: "Stop adding. List what you already have. Pick the most critical item. Sequence from there.",
  },
  {
    trigger: "Jumping ahead",
    action:
      'Ask: "What has to be true before this step is even possible?" Work backward until you find the real starting point.',
  },
  {
    trigger: "Missing pieces",
    action:
      'Ask: "Who is affected? What else moves when this moves?" Every action has a ripple. Name the ripples.',
  },
  {
    trigger: "No endpoint",
    action:
      "Return to your 'done' sentence. If you can check every item in it, you're done. If not, finish those items only.",
  },
];

/**
 * ThinkingFieldGuide
 *
 * Props:
 *  open              - boolean
 *  onClose           - () => void
 *  mandatory         - boolean: novice must check all boxes (blocks submit)
 *  showPenaltyWarning- boolean: master/GM are warned about penalty
 *  penaltyPoints     - number: penalty amount to display
 *  onMandatoryComplete - () => void: called when novice finishes checklist and confirms
 */
export default function ThinkingFieldGuide({
  open,
  onClose,
  mandatory = false,
  showPenaltyWarning = false,
  penaltyPoints = 0,
  onMandatoryComplete = null,
}) {
  const [checks, setChecks] = useState(Array(6).fill(false));
  const allChecked = checks.every(Boolean);
  const checkedCount = checks.filter(Boolean).length;

  const toggleCheck = (i) => {
    const next = [...checks];
    next[i] = !next[i];
    setChecks(next);
  };

  const handleComplete = () => {
    if (allChecked) {
      onMandatoryComplete?.();
    }
  };

  return (
    <Dialog open={open} onOpenChange={mandatory ? undefined : onClose}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                Thinking Field Guide
              </DialogTitle>
              <p className="text-sm text-slate-500 mt-1">
                Use this whenever you're stuck, going in circles, or about to act
              </p>
            </div>
            {!mandatory && (
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 mt-1 flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </DialogHeader>

        {/* Penalty warning for Master / Grand Master */}
        {showPenaltyWarning && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800">
              <strong>
                -{penaltyPoints} point penalty already applied
              </strong>{" "}
              for consulting this guide at your level. Masters are expected to think independently.
            </p>
          </div>
        )}

        {/* Mandatory notice for Novice */}
        {mandatory && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800 font-medium">
              ✱ Complete the Step 3 checklist below ({checkedCount}/6) to unlock your submit button.
            </p>
          </div>
        )}

        <div className="space-y-6 mt-2">
          {/* Step 1 */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Badge className="bg-indigo-600 text-white text-xs">Step 1</Badge>
              <h3 className="font-bold text-slate-900">Before You Think or Act</h3>
            </div>
            <div className="space-y-2">
              {STEP1_ITEMS.map((item) => (
                <div key={item.number} className="flex gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                    {item.number}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{item.title}</p>
                    <p className="text-sm text-slate-600 mt-0.5">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Step 2 — Six Forcing Questions */}
          <section>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-indigo-600 text-white text-xs">Step 2</Badge>
              <h3 className="font-bold text-slate-900">The Six Forcing Questions</h3>
            </div>
            <p className="text-xs text-slate-500 uppercase tracking-wide mb-3">
              Ask these before concluding anything. Out loud.
            </p>
            <div className="space-y-2">
              {SIX_QUESTIONS.map((q, i) => (
                <div key={i} className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium text-blue-900">
                    <span className="text-blue-400 mr-2 text-xs uppercase">
                      {["First", "Second", "Third", "Fourth", "Fifth", "Sixth"][i]}
                    </span>
                    {q}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Step 3 — Completeness Check */}
          <section>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-indigo-600 text-white text-xs">Step 3</Badge>
              <h3 className="font-bold text-slate-900">Completeness Check</h3>
            </div>
            <p className="text-xs text-slate-500 uppercase tracking-wide mb-3">
              {mandatory
                ? "Check each before you submit:"
                : "Before you commit to any answer or action:"}
            </p>
            <div className="space-y-2">
              {COMPLETENESS_CHECKS.map((check, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                    checks[i]
                      ? "bg-green-50 border-green-300"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <Checkbox
                    id={`tfg-check-${i}`}
                    checked={checks[i]}
                    onCheckedChange={() => toggleCheck(i)}
                    className="mt-0.5"
                  />
                  <label
                    htmlFor={`tfg-check-${i}`}
                    className="text-sm text-slate-700 cursor-pointer select-none"
                  >
                    {check}
                  </label>
                </div>
              ))}
            </div>
          </section>

          {/* Emergency Rules */}
          <section>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <h4 className="font-bold text-amber-900 mb-3 text-sm uppercase tracking-wide">
                Emergency Rules — When You're Stuck or Spinning
              </h4>
              <div className="space-y-3">
                {EMERGENCY_RULES.map((rule, i) => (
                  <div key={i} className="flex gap-3 text-sm">
                    <span className="font-bold text-amber-800 min-w-[110px] flex-shrink-0">
                      {rule.trigger}
                    </span>
                    <span className="text-amber-700">{rule.action}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* The Master Rule */}
          <section className="bg-slate-900 text-white p-4 rounded-lg">
            <h4 className="font-bold mb-2 text-sm uppercase tracking-wide text-slate-300">
              The Master Rule
            </h4>
            <p className="text-sm text-slate-300 leading-relaxed">
              Your brain skips the middle steps. Every tool on this card acts as if the middle steps
              are impossible to skip. Use them every time — not just when things are hard. The habit
              is the point.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="mt-6">
          {mandatory ? (
            <Button
              onClick={handleComplete}
              disabled={!allChecked}
              className={`w-full h-11 font-semibold ${
                allChecked
                  ? "bg-green-600 hover:bg-green-700 text-white"
                  : "bg-slate-200 text-slate-500 cursor-not-allowed"
              }`}
            >
              {allChecked ? (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Checklist Complete — Submit My Answer
                </>
              ) : (
                `Check all items (${checkedCount}/6) to submit`
              )}
            </Button>
          ) : (
            <Button onClick={onClose} className="w-full" variant="outline">
              Close
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}