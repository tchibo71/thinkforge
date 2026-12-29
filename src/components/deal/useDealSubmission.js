import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { DEAL_STEPS, compileDealAnswer } from "@/lib/dealBehindDeal";
import { buildDealEvaluationPrompt, DEAL_EVALUATION_SCHEMA } from "@/lib/dealBehindDealPrompts";

const clampScore = (score) => Math.round(Math.min(100, Math.max(0, score)));

export function useDealSubmission({ exercise, user, startTime }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  const submit = async (responses, analysis) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const compiled = compileDealAnswer(responses, analysis);
      const evaluation = await base44.integrations.Core.InvokeLLM({
        prompt: buildDealEvaluationPrompt(exercise, compiled),
        response_json_schema: DEAL_EVALUATION_SCHEMA,
      });

      const stepScores = DEAL_STEPS.map(({ number }) => {
        const found = evaluation.step_scores.find((s) => s.step === number);
        if (!found) throw new Error("Incomplete evaluation");
        return { ...found, score: clampScore(found.score) };
      });
      const score = Math.round(stepScores.reduce((sum, s) => sum + s.score, 0) / stepScores.length);

      const saved = await base44.entities.UserProgress.create({
        user_email: user.email,
        exercise_id: exercise.id,
        user_answer: compiled,
        protocol_responses: { ...responses, analysis },
        step_scores: stepScores,
        ai_feedback: evaluation.feedback,
        score,
        time_spent: Math.round((Date.now() - startTime) / 1000),
        completed: true,
      });
      queryClient.invalidateQueries({ queryKey: ["userProgress"] });
      queryClient.invalidateQueries({ queryKey: ["allUserProgress"] });
      return saved;
    } catch (err) {
      console.error("Error evaluating Real Deal answer:", err);
      setError("Your answer couldn't be evaluated. Nothing you wrote was lost, so please try again.");
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  return { submit, isSubmitting, error };
}