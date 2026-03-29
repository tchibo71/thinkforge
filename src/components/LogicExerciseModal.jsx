import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Send, CheckCircle2, XCircle, Lock, Sparkles, RefreshCw, Target, AlertTriangle, X } from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import SelfAssessmentWidget from "./SelfAssessmentWidget";
import PaywallModal from "./PaywallModal";
import { useDailyLimit } from "./useDailyLimit";
import RuleTracePopup from "./RuleTracePopup";
import ChallengeGradeForm from "./ChallengeGradeForm";

function gradeAnswer(userAnswer, exercise) {
  if (exercise.answer_options && exercise.answer_options.length > 0) {
    const selectedOption = exercise.answer_options.find(opt => opt.value === userAnswer);
    if (selectedOption) {
      return {
        isCorrect: selectedOption.is_correct,
        score: selectedOption.is_correct ? 100 : 0,
        explanation: selectedOption.explanation || (selectedOption.is_correct ? exercise.correct_explanation : exercise.incorrect_explanation),
        correctAnswer: exercise.answer_options.find(opt => opt.is_correct)?.label || exercise.correct_answer
      };
    }
  }

  const normalizedUser = userAnswer.trim().toLowerCase();
  const normalizedCorrect = (exercise.correct_answer || "").trim().toLowerCase();
  const isCorrect = normalizedUser === normalizedCorrect ||
    normalizedUser.includes(normalizedCorrect) ||
    normalizedCorrect.includes(normalizedUser);

  return {
    isCorrect,
    score: isCorrect ? 100 : 0,
    explanation: isCorrect ? exercise.correct_explanation : exercise.incorrect_explanation,
    correctAnswer: exercise.correct_answer
  };
}

export default function LogicExerciseModal({ exercise, onClose, user }) {
  const [answer, setAnswer] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [showSubscriptionPrompt, setShowSubscriptionPrompt] = useState(false);
  const [showBiasAlert, setShowBiasAlert] = useState(false);
  const [startTime] = useState(Date.now());
  const [showPaywall, setShowPaywall] = useState(false);
  const [showRuleTrace, setShowRuleTrace] = useState(false);
  const queryClient = useQueryClient();

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email, status: 'active' }) : [],
    enabled: !!user,
    initialData: [],
  });

  const { data: allProgress = [] } = useQuery({
    queryKey: ['allUserProgress', user?.email],
    queryFn: () => user ? base44.entities.UserProgress.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const { todayExercises, dailyLimit, canStartExercise } = useDailyLimit(allProgress, subscriptions);

  const hasAccess = () =>
    subscriptions.some(sub => sub.subscription_type === 'logic_rules' || sub.subscription_type === 'bundle');

  const hasMultipleChoice = exercise.answer_options && exercise.answer_options.length > 0;

  const submitAnswer = async () => {
    const userAnswer = hasMultipleChoice ? selectedOption : answer;
    if (!userAnswer.trim() || !user) return;

    if (!hasAccess()) {
      setShowSubscriptionPrompt(true);
      return;
    }

    if (!canStartExercise) {
      setShowPaywall(true);
      return;
    }

    const timeSpent = (Date.now() - startTime) / 1000;
    if ((exercise.level === 'advanced' || exercise.level === 'expert') && timeSpent < 20) {
      setShowBiasAlert(true);
      setTimeout(() => setShowBiasAlert(false), 5000);
    }

    const gradeResult = gradeAnswer(userAnswer, exercise);
    setResult(gradeResult);
    setIsSubmitted(true);

    if (!gradeResult.isCorrect) {
      setShowRuleTrace(true);
    }

    await base44.entities.UserProgress.create({
      user_email: user.email,
      exercise_id: exercise.id,
      user_answer: userAnswer,
      ai_feedback: gradeResult.explanation || "Graded by rules engine.",
      score: gradeResult.score,
      completed: true
    });

    queryClient.invalidateQueries({ queryKey: ['userProgress'] });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl w-full flex flex-col p-0 sm:rounded-lg rounded-none" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, transform: 'none', maxWidth: '100vw', height: '100%', maxHeight: '100%' }}>
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-80">

          {showBiasAlert && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="sticky top-0 z-50 bg-amber-100 border border-amber-400 rounded-lg p-3 flex items-center justify-between shadow-lg mb-4"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <span className="text-amber-800 text-sm font-medium">
                  Alert: Check for Anchoring or Availability Bias before proceeding.
                </span>
              </div>
              <button onClick={() => setShowBiasAlert(false)} className="text-amber-600 hover:text-amber-800">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          <DialogHeader className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Badge className={
                exercise.level === 'beginner' ? 'bg-green-100 text-green-700' :
                exercise.level === 'intermediate' ? 'bg-blue-100 text-blue-700' :
                exercise.level === 'advanced' ? 'bg-purple-100 text-purple-700' :
                'bg-orange-100 text-orange-700'
              }>
                {exercise.level}
              </Badge>
              <Badge variant="outline" className="border-blue-300 text-blue-700">
                <Target className="w-3 h-3 mr-1" />
                Logic Rules
              </Badge>
            </div>
            <DialogTitle className="text-2xl">{exercise.title}</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Scenario content */}
            <div className="bg-slate-50 p-4 pb-10 rounded-lg">
              <h3 className="font-semibold text-slate-900 mb-2">Statement / Content:</h3>
              <p className="text-slate-700 whitespace-pre-wrap">{exercise.content}</p>
            </div>

            {/* Question */}
            <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
              <h3 className="font-semibold text-blue-900 mb-1">Your Task:</h3>
              <p className="text-blue-800">{exercise.question}</p>
            </div>

            {/* Subscription prompt */}
            {showSubscriptionPrompt && (
              <div className="bg-purple-50 p-6 rounded-lg border-2 border-purple-300">
                <div className="flex items-start gap-3">
                  <Lock className="w-6 h-6 text-purple-600 flex-shrink-0 mt-1" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-purple-900 mb-2">Subscription Required</h3>
                    <p className="text-purple-800 mb-4">
                      Subscribe to access grading and feedback for Logic Rules exercises.
                    </p>
                    <Link to={createPageUrl("Pricing")}>
                      <Button className="bg-purple-600 hover:bg-purple-700 text-white">
                        <Sparkles className="w-4 h-4 mr-2" />
                        View Pricing Plans
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* BEFORE SUBMIT: answer input */}
            {!isSubmitted && (
              <div>
                <label className="block font-semibold text-slate-900 mb-3">Your Answer:</label>
                {hasMultipleChoice ? (
                  <RadioGroup value={selectedOption} onValueChange={setSelectedOption} className="space-y-3">
                    {exercise.answer_options.map((option, index) => (
                      <div key={index} className="flex items-center space-x-3 p-4 bg-white border rounded-lg hover:border-blue-300 transition-colors">
                        <RadioGroupItem value={option.value} id={`option-${index}`} />
                        <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                          {option.label}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                ) : (
                  <Textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Type your answer here..."
                    className="min-h-[80px] max-h-[160px] text-base"
                  />
                )}
              </div>
            )}

            {/* AFTER SUBMIT: results, explanation, sample answer, key points */}
            {isSubmitted && result && (
              <div className="space-y-4">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Card className={result.isCorrect ? 'border-2 border-green-500 bg-green-50' : 'border-2 border-red-500 bg-red-50'}>
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        {result.isCorrect ? (
                          <CheckCircle2 className="w-8 h-8 text-green-600" />
                        ) : (
                          <XCircle className="w-8 h-8 text-red-600" />
                        )}
                        <div>
                          <h3 className={`text-xl font-bold ${result.isCorrect ? 'text-green-800' : 'text-red-800'}`}>
                            {result.isCorrect ? 'Correct!' : 'Incorrect'}
                          </h3>
                          <p className="text-sm text-slate-600">Score: {result.score}%</p>
                        </div>
                      </div>

                      <div className="h-3 bg-slate-200 rounded-full overflow-hidden mb-4">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${result.score}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className={`h-full ${result.isCorrect ? 'bg-green-600' : 'bg-red-600'}`}
                        />
                      </div>

                      <div className="mb-4">
                        <p className="font-semibold text-slate-900 mb-1">Your Answer:</p>
                        <p className="text-slate-700 bg-white p-3 rounded border">
                          {hasMultipleChoice
                            ? exercise.answer_options.find(o => o.value === selectedOption)?.label || selectedOption
                            : answer}
                        </p>
                      </div>

                      {!result.isCorrect && result.correctAnswer && (
                        <div className="mb-4">
                          <p className="font-semibold text-green-800 mb-1">Correct Answer:</p>
                          <p className="text-green-700 bg-green-100 p-3 rounded border border-green-300">
                            {hasMultipleChoice
                              ? exercise.answer_options.find(o => o.is_correct)?.label || result.correctAnswer
                              : result.correctAnswer}
                          </p>
                        </div>
                      )}

                      {result.explanation && (
                        <div>
                          <p className="font-semibold text-slate-900 mb-1">Explanation:</p>
                          <p className="text-slate-700 bg-white p-3 rounded border whitespace-pre-wrap">
                            {result.explanation}
                          </p>
                        </div>
                      )}

                      {!result.isCorrect && (
                        <RuleTracePopup
                          show={showRuleTrace}
                          onClose={() => setShowRuleTrace(false)}
                          exercise={exercise}
                          userAnswer={hasMultipleChoice ? selectedOption : answer}
                        />
                      )}
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Sample Answer — only shown after submit */}
                {exercise.sample_answer && (
                  <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                    <h4 className="font-semibold text-amber-900 mb-2">Sample Answer:</h4>
                    <p className="text-slate-700 whitespace-pre-wrap">{exercise.sample_answer}</p>
                  </div>
                )}

                {/* Key Points — only shown after submit */}
                {exercise.key_points && exercise.key_points.length > 0 && (
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-blue-900 mb-2">Key Points to Remember:</h4>
                    <ul className="list-disc list-inside space-y-1 text-slate-700">
                      {exercise.key_points.map((point, i) => (
                        <li key={i}>{point}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <SelfAssessmentWidget
                  user={user}
                  exerciseId={exercise.id}
                  exerciseType="logic_rules"
                />

                <ChallengeGradeForm
                  exerciseId={exercise.id}
                  exerciseType="logic_rules"
                  originalScore={result.score}
                  user={user}
                />
              </div>
            )}
          </div>

          <PaywallModal
            open={showPaywall}
            onClose={() => setShowPaywall(false)}
            exercisesUsed={todayExercises}
            dailyLimit={dailyLimit}
            exerciseTitle={exercise.title}
            exerciseContent={exercise.content}
          />
        </div>

        <DialogFooter className="px-4 py-3 border-t border-slate-200 bg-white shrink-0">
          {!isSubmitted ? (
            <>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button
                onClick={submitAnswer}
                disabled={hasMultipleChoice ? !selectedOption : !answer.trim()}
                className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white"
              >
                <Send className="w-4 h-4 mr-2" />
                Submit Answer
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={onClose}>Close</Button>
              <Button
                onClick={onClose}
                className="bg-gradient-to-r from-blue-500 to-cyan-600 text-white"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Another Exercise
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}