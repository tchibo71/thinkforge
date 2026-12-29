import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Loader2, Send } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import AdaptiveDifficultyEngine from "@/components/AdaptiveDifficultyEngine";
import ChallengeGradeForm from "@/components/ChallengeGradeForm";
import PaywallModal from "@/components/PaywallModal";
import SelfAssessmentWidget from "@/components/SelfAssessmentWidget";
import { useDailyLimit } from "@/components/useDailyLimit";
import { DEAL_TYPE, canSubmitDeal, isProtocolRequired } from "@/lib/dealBehindDeal";
import { LEVEL_BADGE_CLASS, LEVEL_DISPLAY } from "@/lib/levels";
import DealAnswerForm from "./DealAnswerForm";
import DealProtocolGuide from "./DealProtocolGuide";
import DealResults from "./DealResults";
import { useDealSubmission } from "./useDealSubmission";

export default function DealExerciseModal({ exercise, progress, allProgress, user, onClose }) {
  const [responses, setResponses] = useState({});
  const [analysis, setAnalysis] = useState("");
  const [result, setResult] = useState(progress?.completed ? progress : null);
  const [justScored, setJustScored] = useState(false);
  const [levelMessage, setLevelMessage] = useState(null);
  const [showGuide, setShowGuide] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [startTime] = useState(Date.now());
  const { submit, isSubmitting, error } = useDealSubmission({ exercise, user, startTime });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ["subscriptions", user?.email],
    queryFn: () => base44.entities.Subscription.filter({ user_email: user.email, status: "active" }),
    enabled: !!user,
  });
  const { todayExercises, dailyLimit, canStartExercise } = useDailyLimit(allProgress, subscriptions);

  const handleSubmit = async () => {
    if (!canStartExercise) {
      setShowPaywall(true);
      return;
    }
    const saved = await submit(responses, analysis);
    if (saved) {
      setResult(saved);
      setJustScored(true);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader className="text-left">
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <Badge className={LEVEL_BADGE_CLASS[exercise.level]}>{LEVEL_DISPLAY[exercise.level]}</Badge>
            <Badge variant="outline">Real Deal</Badge>
          </div>
          <DialogTitle className="pt-2 text-2xl">{exercise.title}</DialogTitle>
        </DialogHeader>

        <div className="min-w-0 space-y-6">
          <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-slate-700">{exercise.content}</p>
          <div className="space-y-3 rounded-lg bg-teal-50 p-4">
            <h3 className="font-semibold text-teal-900">Your Task</h3>
            <p className="text-teal-900">{exercise.question}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowGuide(true)}>
              <BookOpen /> Protocol Guide
            </Button>
          </div>

          {result ? (
            <>
              {levelMessage && <p className="rounded-lg bg-teal-600 p-4 font-semibold text-white">{levelMessage}</p>}
              <DealResults result={result} />
              <SelfAssessmentWidget user={user} exerciseId={exercise.id} exerciseType={DEAL_TYPE} />
              <ChallengeGradeForm exerciseId={exercise.id} exerciseType={DEAL_TYPE} originalScore={result.score} user={user} />
            </>
          ) : (
            <DealAnswerForm
              required={isProtocolRequired(exercise.level)}
              responses={responses}
              onResponseChange={(key, value) => setResponses((prev) => ({ ...prev, [key]: value }))}
              analysis={analysis}
              onAnalysisChange={setAnalysis}
              disabled={isSubmitting}
            />
          )}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </div>

        {justScored && (
          <AdaptiveDifficultyEngine
            user={user}
            exerciseType={DEAL_TYPE}
            currentScore={result.score}
            onLevelAdjust={(_, message) => setLevelMessage(message)}
          />
        )}
        <DealProtocolGuide open={showGuide} onClose={() => setShowGuide(false)} />
        <PaywallModal
          open={showPaywall}
          onClose={() => setShowPaywall(false)}
          exercisesUsed={todayExercises}
          dailyLimit={dailyLimit}
          exerciseTitle={exercise.title}
          exerciseContent={exercise.content}
        />

        {/* Extra space on phones keeps the last fields above the keyboard */}
        <DialogFooter className={`gap-2 ${result ? "" : "pb-64 md:pb-0"}`}>
          <Button variant="outline" onClick={onClose}>{result ? "Close" : "Cancel"}</Button>
          {!result && (
            <Button
              onClick={handleSubmit}
              disabled={!user || isSubmitting || !canSubmitDeal(exercise.level, responses, analysis)}
              className="bg-teal-600 text-white hover:bg-teal-700"
            >
              {isSubmitting ? <Loader2 className="animate-spin" /> : <Send />}
              {isSubmitting ? "Evaluating..." : "Submit Answer"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}