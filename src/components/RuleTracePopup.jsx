import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RuleTracePopup({ show, onClose, exercise, userAnswer }) {
  if (!show) return null;

  // Extract rule trace from exercise data
  const getRuleTrace = () => {
    const traces = [];
    
    // Check if exercise has answer_options with rule metadata
    if (exercise.answer_options && exercise.answer_options.length > 0) {
      const selectedOption = exercise.answer_options.find(opt => opt.value === userAnswer);
      const correctOption = exercise.answer_options.find(opt => opt.is_correct);
      
      if (selectedOption && !selectedOption.is_correct) {
        // Generate trace based on the option structure
        traces.push({
          ruleId: `R${exercise.answer_options.indexOf(selectedOption) + 1}`,
          variable: selectedOption.label?.substring(0, 30) || userAnswer,
          value: "FALSE",
          reason: "Your selection does not satisfy the logical condition"
        });
        
        if (correctOption) {
          traces.push({
            ruleId: "R-CORRECT",
            variable: correctOption.label?.substring(0, 30) || "Expected answer",
            value: "TRUE",
            reason: "This option satisfies all logical conditions"
          });
        }
      }
    } else if (exercise.correct_answer) {
      // Fallback for text-based answers
      const userNorm = userAnswer.trim().toLowerCase();
      const correctNorm = exercise.correct_answer.trim().toLowerCase();
      
      traces.push({
        ruleId: "R1",
        variable: `User Input: "${userAnswer.substring(0, 20)}${userAnswer.length > 20 ? '...' : ''}"`,
        value: "FALSE",
        reason: `Does not match expected: "${exercise.correct_answer.substring(0, 20)}${exercise.correct_answer.length > 20 ? '...' : ''}"`
      });
    }

    return traces;
  };

  const traces = getRuleTrace();

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        className="mt-4 bg-amber-50 border-2 border-amber-300 rounded-lg p-4 relative"
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="absolute top-2 right-2 h-6 w-6 p-0"
        >
          <X className="w-4 h-4" />
        </Button>

        <div className="flex items-center gap-2 mb-3">
          <GitBranch className="w-5 h-5 text-amber-600" />
          <h4 className="font-semibold text-amber-900">Rule Trace</h4>
        </div>

        <p className="text-sm text-amber-700 mb-3">
          Here's why your answer was marked incorrect:
        </p>

        <div className="space-y-2">
          {traces.map((trace, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-3 rounded-lg ${
                trace.value === "FALSE" 
                  ? "bg-red-100 border border-red-300" 
                  : "bg-green-100 border border-green-300"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`font-mono text-sm font-bold ${
                  trace.value === "FALSE" ? "text-red-700" : "text-green-700"
                }`}>
                  {trace.ruleId}
                </span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  trace.value === "FALSE" 
                    ? "bg-red-200 text-red-800" 
                    : "bg-green-200 text-green-800"
                }`}>
                  {trace.value}
                </span>
              </div>
              <p className={`text-sm ${
                trace.value === "FALSE" ? "text-red-800" : "text-green-800"
              }`}>
                {trace.variable}
              </p>
              <p className="text-xs text-slate-600 mt-1 italic">
                {trace.reason}
              </p>
            </motion.div>
          ))}
        </div>

        <div className="mt-3 pt-3 border-t border-amber-200">
          <p className="text-xs text-amber-600 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            Review the logical rules and try again
          </p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}