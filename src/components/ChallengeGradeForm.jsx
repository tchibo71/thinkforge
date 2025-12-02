import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Scale, AlertTriangle, CheckCircle2, X, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const APPEAL_REASONS = [
  { value: "misidentified_key_variable", label: "(A) Misidentified Key Variable", code: "A" },
  { value: "rule_misapplication", label: "(B) Rule Misapplication", code: "B" },
  { value: "different_valid_outcome", label: "(C) Different Valid Outcome Possible", code: "C" },
  { value: "factual_error", label: "(D) Factual Error", code: "D" },
];

// Pre-written official responses - NO LLM needed
const OFFICIAL_RESPONSES = {
  misidentified_key_variable: "Reason A (Misidentified Key Variable) is acknowledged and has been logged for expert review. The official grade remains unchanged based on the primary rule set. Your reflection has been recorded and may inform future exercise calibration.",
  rule_misapplication: "Reason B (Rule Misapplication) is acknowledged and has been logged for expert review. The official grade remains unchanged based on the primary rule set. Our team will review the rule application logic as part of ongoing quality assurance.",
  different_valid_outcome: "Reason C (Different Valid Outcome Possible) is acknowledged and has been logged for expert review. The official grade remains unchanged based on the primary rule set. Alternative valid outcomes are considered in aggregate scoring metrics.",
  factual_error: "Reason D (Factual Error) is acknowledged and has been logged for expert review. The official grade remains unchanged pending verification. If a factual error is confirmed, affected scores may be adjusted in a future update.",
};

export default function ChallengeGradeForm({ 
  exerciseId, 
  exerciseType, 
  originalScore, 
  user, 
  onClose 
}) {
  const [showForm, setShowForm] = useState(false);
  const [appealReason, setAppealReason] = useState("");
  const [reflectionText, setReflectionText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [officialResponse, setOfficialResponse] = useState("");

  const MIN_CHARS = 200;
  const canSubmit = appealReason && reflectionText.length >= MIN_CHARS;

  const handleSubmit = async () => {
    if (!canSubmit || !user) return;

    setIsSubmitting(true);

    // Get pre-written response from lookup
    const response = OFFICIAL_RESPONSES[appealReason];

    // Log to database - NO LLM call
    await base44.entities.GradeAppeal.create({
      user_email: user.email,
      exercise_id: exerciseId,
      exercise_type: exerciseType,
      original_score: originalScore,
      appeal_reason: appealReason,
      reflection_text: reflectionText,
      official_response: response,
      status: "submitted"
    });

    setOfficialResponse(response);
    setSubmitted(true);
    setIsSubmitting(false);
  };

  if (!showForm) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowForm(true)}
        className="border-amber-300 text-amber-700 hover:bg-amber-50"
      >
        <Scale className="w-4 h-4 mr-2" />
        Challenge Grade
      </Button>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        exit={{ opacity: 0, height: 0 }}
      >
        <Card className="border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 mt-4">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg text-amber-900">
                <Scale className="w-5 h-5" />
                Grade Appeal Form
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowForm(false)}
                className="h-8 w-8 p-0"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            {!submitted && (
              <p className="text-sm text-amber-700">
                Submit a structured appeal for expert review. This will not change your grade immediately.
              </p>
            )}
          </CardHeader>

          <CardContent className="space-y-4">
            {!submitted ? (
              <>
                {/* Step 1: Select Appeal Reason */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Step 1: Select Appeal Reason <span className="text-red-500">*</span>
                  </label>
                  <Select value={appealReason} onValueChange={setAppealReason}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Select a reason for your appeal..." />
                    </SelectTrigger>
                    <SelectContent>
                      {APPEAL_REASONS.map((reason) => (
                        <SelectItem key={reason.value} value={reason.value}>
                          {reason.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Step 2: Required Reflection */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Step 2: Explain Your Reasoning <span className="text-red-500">*</span>
                  </label>
                  <Textarea
                    value={reflectionText}
                    onChange={(e) => setReflectionText(e.target.value)}
                    placeholder="Explain why you believe the grade should be reconsidered. Be specific about which aspects of your answer were evaluated incorrectly..."
                    className="min-h-[120px] bg-white"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-2">
                      {reflectionText.length < MIN_CHARS && (
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                      )}
                      <span className={`text-sm ${reflectionText.length >= MIN_CHARS ? 'text-green-600' : 'text-amber-600'}`}>
                        {reflectionText.length}/{MIN_CHARS} characters minimum
                      </span>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={!canSubmit || isSubmitting}
                    className="bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Appeal"}
                  </Button>
                </div>
              </>
            ) : (
              /* Official Response - Pre-written, NO LLM */
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="bg-white p-4 rounded-lg border border-green-300">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <h4 className="font-semibold text-green-900">Appeal Submitted Successfully</h4>
                  </div>
                  
                  <div className="mb-3">
                    <Badge className="bg-amber-100 text-amber-800">
                      {APPEAL_REASONS.find(r => r.value === appealReason)?.label}
                    </Badge>
                  </div>

                  <div className="bg-slate-50 p-3 rounded border border-slate-200">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="w-4 h-4 text-slate-600" />
                      <span className="text-sm font-semibold text-slate-700">Official Response:</span>
                    </div>
                    <p className="text-slate-700 text-sm">{officialResponse}</p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  className="w-full"
                >
                  Close
                </Button>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}