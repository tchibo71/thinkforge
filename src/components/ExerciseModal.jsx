import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Send, CheckCircle2, Lock, Sparkles, AlertTriangle, Layers, RefreshCw, X, BookOpen, Brain } from "lucide-react";
import { motion } from "framer-motion";
import BiasDetector from "./BiasDetector";
import MultiDomainAnalysis from "./MultiDomainAnalysis";
import AdaptiveDifficultyEngine from "./AdaptiveDifficultyEngine";
import SelfAssessmentWidget from "./SelfAssessmentWidget";
import ImpactUncertaintyMatrix from "./ImpactUncertaintyMatrix";
import PaywallModal from "./PaywallModal";
import { useDailyLimit } from "./useDailyLimit";
import ChallengeGradeForm from "./ChallengeGradeForm";
import ThinkingFieldGuide from "./ThinkingFieldGuide";
import NoviceScaffold from "./NoviceScaffold";
import RudyProtocolGuide from "./protocols/RudyProtocolGuide";
import { normalizeLevel, LEVEL_BADGE_CLASS, LEVEL_DISPLAY, LEVEL_GUIDE_PENALTY } from "@/lib/levels";

export default function ExerciseModal({ exercise, progress, onClose, user }) {
  const [answer, setAnswer] = useState(progress?.user_answer || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(progress?.ai_feedback || null);
  const [score, setScore] = useState(progress?.score || null);
  const [showSubscriptionPrompt, setShowSubscriptionPrompt] = useState(false);
  const [biases, setBiases] = useState([]);
  const [progressId, setProgressId] = useState(progress?.id || null);
  const [levelAdjustment, setLevelAdjustment] = useState(null);
  const [showBiasAlert, setShowBiasAlert] = useState(false);
  const [startTime] = useState(Date.now());
  const [showGuide, setShowGuide] = useState(false);
  const [showRudyGuide, setShowRudyGuide] = useState(false);
  const [guideAppliedPenalty, setGuideAppliedPenalty] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false); // novice: waiting for checklist
  const [scorePenalty, setScorePenalty] = useState(0);
  const queryClient = useQueryClient();

  const level = normalizeLevel(exercise.level || 'novice');
  const isNovice = level === 'novice';
  const isBeginner = level === 'beginner';
  const isIntermediateLow = level === 'intermediate_low';
  const isGuideHidden = level === 'intermediate_advanced' || level === 'advanced';
  const isPenaltyLevel = level === 'master' || level === 'grand_master';
  const penaltyPoints = LEVEL_GUIDE_PENALTY[level] || 0;
  const [scaffoldUnlocked, setScaffoldUnlocked] = useState(false);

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

  const { isPremium, todayExercises, dailyLimit, canStartExercise } = useDailyLimit(allProgress, subscriptions);
  const [showPaywall, setShowPaywall] = useState(false);

  const hasAccess = () => {
    const typeMap = {
      'scenario_analysis': 'scenario_analysis',
      'logic_rules': 'logic_rules'
    };
    const requiredType = typeMap[exercise.type];
    return subscriptions.some(sub => 
      sub.subscription_type === requiredType || sub.subscription_type === 'bundle'
    );
  };

  // Called by beginner after completing the mandatory checklist in the guide
  const handleGuideComplete = () => {
    setShowGuide(false);
    setPendingSubmit(false);
    doSubmit();
  };

  // Called by NoviceScaffold when all 6 steps are filled
  const handleScaffoldReady = (compiledAnswer) => {
    setAnswer(compiledAnswer);
    setScaffoldUnlocked(true);
  };

  const handleOpenGuide = () => {
    // Apply penalty for Master / Grand Master on first open
    if (isPenaltyLevel && !guideAppliedPenalty) {
      setScorePenalty(penaltyPoints);
      setGuideAppliedPenalty(true);
    }
    setShowGuide(true);
  };

  const submitAnswer = async () => {
    if (!answer.trim() || !user) return;

    if (!hasAccess()) {
      setShowSubscriptionPrompt(true);
      return;
    }

    if (!canStartExercise && !progress?.completed) {
      setShowPaywall(true);
      return;
    }

    // Beginner: must complete field guide checklist first (old Novice behavior)
    if (isBeginner) {
      setPendingSubmit(true);
      setShowGuide(true);
      return;
    }

    doSubmit();
  };

  const doSubmit = async () => {
    // Check for fast submission on advanced+ levels
    const timeSpent = (Date.now() - startTime) / 1000;
    if (['advanced', 'master', 'grand_master'].includes(level) && timeSpent < 20) {
      setShowBiasAlert(true);
      setTimeout(() => setShowBiasAlert(false), 5000);
    }

    setIsSubmitting(true);
    try {
      const evaluationPrompt = `You are an expert educator evaluating a student's critical thinking exercise.

Exercise Title: ${exercise.title}
Level: ${exercise.level}
Question: ${exercise.question}

Student's Answer:
${answer}

Sample Good Answer (for reference):
${exercise.sample_answer || 'Not provided'}

Key Points to Look For:
${exercise.key_points?.map((point, i) => `${i + 1}. ${point}`).join('\n') || 'Not specified'}

Please evaluate this answer and provide:
1. A score from 0-100
2. Constructive feedback highlighting strengths and areas for improvement
3. Specific guidance on what was well-reasoned and what could be developed further

Return your response as JSON with this structure:
{
  "score": <number 0-100>,
  "feedback": "<detailed constructive feedback>"
}`;

      // Combined evaluation: scoring + bias detection in one call
      const enhancedPrompt = evaluationPrompt + `

Additionally, analyze the student's answer for cognitive biases and logical fallacies. 
Look for: confirmation bias, appeal to emotion, false dichotomy, hasty generalization, ad hominem, straw man, slippery slope, circular reasoning, appeal to authority, bandwagon fallacy.

For each bias found, provide:
- bias_type (one of the above)
- highlighted_text (the specific text showing the bias)
- explanation (why it's a bias and how to correct it)
- severity ("minor", "moderate", or "major")

Return your response as JSON with this enhanced structure:
{
  "score": <number 0-100>,
  "feedback": "<detailed constructive feedback>",
  "biases": [
    {
      "bias_type": "<bias_type>",
      "highlighted_text": "<text>",
      "explanation": "<explanation>",
      "severity": "<minor|moderate|major>"
    }
  ]
}`;

      const evaluation = await base44.integrations.Core.InvokeLLM({
        prompt: enhancedPrompt,
        response_json_schema: {
          type: "object",
          properties: {
            score: { type: "number" },
            feedback: { type: "string" },
            biases: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  bias_type: { type: "string" },
                  highlighted_text: { type: "string" },
                  explanation: { type: "string" },
                  severity: { type: "string" }
                }
              }
            }
          }
        }
      });

      // Apply guide penalty for master/GM
      const finalScore = Math.max(0, evaluation.score - scorePenalty);

      const newProgress = await base44.entities.UserProgress.create({
        user_email: user.email,
        exercise_id: exercise.id,
        user_answer: answer,
        ai_feedback: evaluation.feedback + (scorePenalty > 0 ? `\n\n⚠️ Note: -${scorePenalty} points applied for consulting the Thinking Field Guide at ${LEVEL_DISPLAY[level]} level.` : ""),
        score: finalScore,
        completed: true
      });

      setProgressId(newProgress.id);
      setFeedback(evaluation.feedback + (scorePenalty > 0 ? `\n\n⚠️ Note: -${scorePenalty} points applied for consulting the Thinking Field Guide at ${LEVEL_DISPLAY[level]} level.` : ""));
      setScore(finalScore);

      // Store biases
      if (evaluation.biases && evaluation.biases.length > 0) {
        for (const bias of evaluation.biases) {
          await base44.entities.CognitiveBias.create({
            progress_id: newProgress.id,
            user_email: user.email,
            bias_type: bias.bias_type,
            highlighted_text: bias.highlighted_text,
            explanation: bias.explanation,
            severity: bias.severity
          });
        }
        setBiases(evaluation.biases);
      }
      
      queryClient.invalidateQueries({ queryKey: ['userProgress'] });
      setIsSubmitting(false);
    } catch (error) {
      console.error("Error submitting answer:", error);
      const errorMsg = error?.message || error?.toString() || "Unknown error occurred";
      alert(`Error evaluating your answer: ${errorMsg}\n\nPlease try again or contact support if this persists.`);
      setIsSubmitting(false);
    }
  };

  const isCompleted = progress?.completed || score !== null;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Bias Alert Toast */}
        {showBiasAlert && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-4 left-4 right-4 z-50 bg-amber-100 border border-amber-400 rounded-lg p-3 flex items-center justify-between shadow-lg"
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
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Badge className={LEVEL_BADGE_CLASS[level] || 'bg-slate-100 text-slate-700'}>
              {LEVEL_DISPLAY[level] || level}
            </Badge>
            <Badge variant="outline">
              {exercise.type === 'scenario_analysis' ? 'Scenario Analysis' : 'Logic Rules'}
            </Badge>
          </div>
          <DialogTitle className="text-2xl">{exercise.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="bg-slate-50 p-6 rounded-lg">
            <h3 className="font-semibold text-slate-900 mb-3">Scenario / Content:</h3>
            <p className="text-slate-700 whitespace-pre-wrap">{exercise.content}</p>
          </div>

          <div className="bg-blue-50 p-6 rounded-lg border-l-4 border-blue-500">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-blue-900 mb-2">Your Task:</h3>
                <p className="text-blue-800">{exercise.question}</p>
              </div>
              <button
                onClick={() => setShowRudyGuide(true)}
                className="flex-shrink-0 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-700 text-xs font-semibold transition-colors"
                title="Open Rudy Protocol thinking guide"
              >
                <Brain className="w-3.5 h-3.5" />
                Rudy Protocol
              </button>
            </div>
          </div>

          {showSubscriptionPrompt && (
            <div className="bg-purple-50 p-6 rounded-lg border-2 border-purple-300 mb-4">
              <div className="flex items-start gap-3">
                <Lock className="w-6 h-6 text-purple-600 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h3 className="font-semibold text-purple-900 mb-2">Subscription Required for AI Feedback</h3>
                  <p className="text-purple-800 mb-4">
                    Get instant AI evaluation and detailed feedback on your answers with a subscription.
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

          {!isCompleted ? (
            <div className="space-y-3">
              {/* NOVICE: In-process guided scaffold — must complete all 6 steps to unlock answer box */}
              {isNovice && (
                <NoviceScaffold
                  onAnswerReady={handleScaffoldReady}
                  initialAnswer={scaffoldUnlocked ? answer : null}
                />
              )}

              {/* BEGINNER: Info banner — mandatory checklist opens on submit (old Novice behavior) */}
              {isBeginner && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-3">
                  <BookOpen className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-blue-900">Thinking Field Guide required</p>
                    <p className="text-xs text-blue-700 mt-0.5">
                      You must complete the checklist before submitting. It will open when you hit Submit.
                    </p>
                  </div>
                </div>
              )}

              {/* INTERMEDIATE I: Optional guide button (old Beginner behavior) */}
              {isIntermediateLow && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                  onClick={handleOpenGuide}
                >
                  <BookOpen className="w-4 h-4 mr-2" />
                  Thinking Field Guide (Optional)
                </Button>
              )}

              {/* INTERMEDIATE II & ADVANCED: Hidden — working from memory */}

              {/* MASTER / GRAND MASTER: Penalty button */}
              {isPenaltyLevel && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-amber-300 text-amber-700 hover:bg-amber-50"
                  onClick={handleOpenGuide}
                >
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Thinking Guide ({guideAppliedPenalty ? `−${penaltyPoints}pts applied` : `−${penaltyPoints}pt penalty`})
                </Button>
              )}

              {/* Answer box — locked for Novice until scaffold is complete */}
              {(!isNovice || scaffoldUnlocked) && (
                <div>
                  <label className="block font-semibold text-slate-900 mb-2">Your Answer:</label>
                  <Textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Think through the scenario carefully. Consider all angles, identify assumptions, evaluate evidence, and explain your reasoning..."
                    className="min-h-[200px] text-base"
                  />
                </div>
              )}
            </div>
          ) : (
            <Tabs defaultValue="feedback" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="feedback">
                  Feedback
                </TabsTrigger>
                <TabsTrigger value="biases" className="relative">
                  Bias Analysis
                  {biases.length > 0 && (
                    <Badge className="ml-2 h-5 bg-orange-500">{biases.length}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="analysis">
                  Multi-Domain
                </TabsTrigger>
                {exercise.type === 'scenario_analysis' && (
                  <TabsTrigger value="matrix">
                    2x2 Matrix
                  </TabsTrigger>
                )}
              </TabsList>

              <TabsContent value="feedback" className="space-y-4 mt-4">
                <div className="bg-green-50 p-6 rounded-lg border-l-4 border-green-500">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-green-900">Your Score: {score}%</h3>
                  </div>
                  <div className="h-3 bg-green-200 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${score}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="h-full bg-green-600"
                    />
                  </div>
                </div>

                {levelAdjustment && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-r from-purple-500 to-blue-600 text-white p-4 rounded-lg"
                  >
                    <p className="font-semibold flex items-center gap-2">
                      <Sparkles className="w-5 h-5" />
                      {levelAdjustment}
                    </p>
                  </motion.div>
                )}

                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">Your Answer:</h3>
                  <div className="bg-slate-50 p-4 rounded-lg">
                    <p className="text-slate-700 whitespace-pre-wrap">{answer}</p>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">AI Feedback:</h3>
                  <div className="bg-purple-50 p-4 rounded-lg border-l-4 border-purple-500">
                    <p className="text-slate-700 whitespace-pre-wrap">{feedback}</p>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="biases" className="mt-4">
                <BiasDetector 
                  biases={biases} 
                  userLevel={exercise.level}
                />
              </TabsContent>

              <TabsContent value="analysis" className="mt-4">
                <MultiDomainAnalysis 
                  exercise={exercise}
                  userAnswer={answer}
                  user={user}
                />
              </TabsContent>

              {exercise.type === 'scenario_analysis' && (
                <TabsContent value="matrix" className="mt-4">
                  {isPremium ? (
                    <ImpactUncertaintyMatrix exercise={exercise} />
                  ) : (
                    <div className="text-center py-8 bg-slate-50 rounded-lg border-2 border-dashed border-slate-300">
                      <Lock className="w-12 h-12 mx-auto text-slate-400 mb-3" />
                      <h3 className="font-semibold text-slate-700 mb-2">Premium Feature</h3>
                      <p className="text-slate-500 mb-4">Upgrade to access the 2x2 Matrix Tool</p>
                      <Link to={createPageUrl("Pricing")}>
                        <Button className="bg-purple-600 hover:bg-purple-700 text-white">
                          <Sparkles className="w-4 h-4 mr-2" />
                          Upgrade Now
                        </Button>
                      </Link>
                    </div>
                  )}
                </TabsContent>
              )}
            </Tabs>
          )}

          <AdaptiveDifficultyEngine
            user={user}
            exerciseType={exercise.type}
            currentScore={score}
            onLevelAdjust={(newLevel, message) => setLevelAdjustment(message)}
          />

          {isCompleted && (
            <SelfAssessmentWidget
              user={user}
              exerciseId={exercise.id}
              exerciseType={exercise.type}
            />
          )}

          {isCompleted && (
            <ChallengeGradeForm
              exerciseId={exercise.id}
              exerciseType={exercise.type}
              originalScore={score}
              user={user}
            />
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

        <ThinkingFieldGuide
          open={showGuide}
          onClose={() => { setShowGuide(false); setPendingSubmit(false); }}
          mandatory={isBeginner && pendingSubmit}
          showPenaltyWarning={isPenaltyLevel && guideAppliedPenalty}
          penaltyPoints={penaltyPoints}
          onMandatoryComplete={handleGuideComplete}
        />

        <RudyProtocolGuide open={showRudyGuide} onClose={() => setShowRudyGuide(false)} />

        <DialogFooter>
          {!isCompleted ? (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button 
                onClick={submitAnswer}
                disabled={isSubmitting || !answer.trim() || (isNovice && !scaffoldUnlocked)}
                className="bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Submit Answer
                  </>
                )}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button 
                onClick={onClose}
                className="bg-gradient-to-r from-green-500 to-emerald-600 text-white"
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