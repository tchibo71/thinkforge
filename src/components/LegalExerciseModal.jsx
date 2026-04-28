import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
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
import { Loader2, Send, CheckCircle2, BookOpen, MessageSquare, Sparkles, Scale, AlertTriangle, X, Brain } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import SelfAssessmentWidget from "./SelfAssessmentWidget";
import PaywallModal from "./PaywallModal";
import { useDailyLimit } from "./useDailyLimit";
import ChallengeGradeForm from "./ChallengeGradeForm";
import RudyProtocolGuide from "./protocols/RudyProtocolGuide";

export default function LegalExerciseModal({ exercise, progress, onClose, user }) {
  const [answer, setAnswer] = useState(progress?.user_answer || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(progress?.ai_feedback || null);
  const [score, setScore] = useState(progress?.score || null);
  const [showArgumentSection, setShowArgumentSection] = useState(false);
  const [counterArgument, setCounterArgument] = useState("");
  const [isDebating, setIsDebating] = useState(false);
  const [debateHistory, setDebateHistory] = useState([]);
  const [finalScore, setFinalScore] = useState(null);
  const [showBiasAlert, setShowBiasAlert] = useState(false);
  const [showRudyGuide, setShowRudyGuide] = useState(false);
  const [startTime] = useState(Date.now());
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
  const [showPaywall, setShowPaywall] = useState(false);

  const submitAnswer = async () => {
    if (!answer.trim() || !user) return;

    if (!canStartExercise && !progress?.completed) {
      setShowPaywall(true);
      return;
    }

    // Check for fast submission on advanced/expert levels
    const timeSpent = (Date.now() - startTime) / 1000;
    if ((exercise.level === 'advanced' || exercise.level === 'expert') && timeSpent < 20) {
      setShowBiasAlert(true);
      setTimeout(() => setShowBiasAlert(false), 5000);
    }

    setIsSubmitting(true);
    try {
      const evaluationPrompt = `You are an expert legal educator evaluating a law student's legal reasoning exercise based on US Federal Code.

Exercise Title: ${exercise.title}
Level: ${exercise.level}

Legal Scenario:
${exercise.content}

Question:
${exercise.question}

Federal Code References:
${exercise.federal_code_references?.join(', ') || 'General federal law principles'}

Student's Legal Argument:
${answer}

Sample Strong Answer (for reference):
${exercise.sample_answer || 'Not provided'}

Key Legal Points to Evaluate:
${exercise.key_points?.map((point, i) => `${i + 1}. ${point}`).join('\n') || 'Not specified'}

Please evaluate this legal argument considering:
1. Proper identification and application of relevant federal statutes
2. Logical structure of legal reasoning (IRAC or similar method)
3. Analysis of facts in relation to law
4. Recognition of counterarguments or alternative interpretations
5. Quality of legal conclusions and recommendations
6. Citation and reference to federal code where appropriate

Provide:
1. A score from 0-100
2. Detailed constructive feedback on their legal reasoning
3. Specific guidance on how to improve legal analysis and argumentation
4. Note any missing elements of strong legal reasoning

Return your response as JSON:
{
  "score": <number 0-100>,
  "feedback": "<detailed constructive feedback on legal reasoning>"
}`;

      const evaluation = await base44.integrations.Core.InvokeLLM({
        prompt: evaluationPrompt,
        response_json_schema: {
          type: "object",
          properties: {
            score: { type: "number" },
            feedback: { type: "string" }
          }
        }
      });

      await base44.entities.UserProgress.create({
        user_email: user.email,
        exercise_id: exercise.id,
        user_answer: answer,
        ai_feedback: evaluation.feedback,
        score: evaluation.score,
        completed: true
      });

      setFeedback(evaluation.feedback);
      setScore(evaluation.score);
      
      queryClient.invalidateQueries({ queryKey: ['userProgress'] });
    } catch (error) {
      console.error("Error submitting answer:", error);
    }
    setIsSubmitting(false);
  };

  const submitCounterArgument = async () => {
    if (!counterArgument.trim()) return;

    setIsDebating(true);
    try {
      const debatePrompt = `You are an expert legal educator engaged in a Socratic dialogue with a law student about their legal reasoning.

Original Exercise:
${exercise.title}

Original Student Answer:
${answer}

Your Initial Feedback & Score (${score}/100):
${feedback}

Student's Counter-Argument:
${counterArgument}

The student is challenging your evaluation. Please:
1. Carefully consider their counter-argument
2. Acknowledge any valid points they make
3. Explain whether their argument changes your assessment
4. If their counter-argument demonstrates deeper legal understanding you initially missed, adjust the score upward (maximum increase: 15 points)
5. If their counter-argument reveals fundamental misunderstandings, explain why and maintain or lower the score
6. Provide a thoughtful, educational response that continues the legal dialogue

Consider:
- Did they cite additional relevant law or precedent?
- Did they identify flaws in your reasoning?
- Did they demonstrate deeper understanding than initially shown?
- Are they making valid legal arguments or just defending a weak position?

Return your response as JSON:
{
  "response": "<your thoughtful response to their counter-argument>",
  "adjusted_score": <number 0-100, can be same or different from original>,
  "score_justification": "<brief explanation of score adjustment or maintenance>"
}`;

      const aiResponse = await base44.integrations.Core.InvokeLLM({
        prompt: debatePrompt,
        response_json_schema: {
          type: "object",
          properties: {
            response: { type: "string" },
            adjusted_score: { type: "number" },
            score_justification: { type: "string" }
          }
        }
      });

      const newDebateEntry = {
        studentArgument: counterArgument,
        aiResponse: aiResponse.response,
        scoreChange: aiResponse.adjusted_score - score
      };

      setDebateHistory([...debateHistory, newDebateEntry]);
      setFinalScore(aiResponse.adjusted_score);
      setCounterArgument("");

      // Update the progress record if score changed significantly
      if (Math.abs(aiResponse.adjusted_score - score) >= 5) {
        await base44.entities.UserProgress.update(progress.id, {
          score: aiResponse.adjusted_score,
          ai_feedback: feedback + "\n\n[After Counter-Argument]\n" + aiResponse.response
        });
        queryClient.invalidateQueries({ queryKey: ['userProgress'] });
      }

    } catch (error) {
      console.error("Error in debate:", error);
    }
    setIsDebating(false);
  };

  const isCompleted = progress?.completed || score !== null;
  const displayScore = finalScore !== null ? finalScore : score;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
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
            <Badge className={
              exercise.level === 'beginner' ? 'bg-green-100 text-green-700' :
              exercise.level === 'intermediate' ? 'bg-blue-100 text-blue-700' :
              exercise.level === 'advanced' ? 'bg-purple-100 text-purple-700' :
              'bg-orange-100 text-orange-700'
            }>
              {exercise.level}
            </Badge>
            <Badge variant="outline" className="border-amber-300 text-amber-700">
              Legal Reasoning
            </Badge>
          </div>
          <DialogTitle className="text-2xl">{exercise.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="bg-amber-50 p-6 rounded-lg border border-amber-200">
            <h3 className="font-semibold text-amber-900 mb-3">Legal Scenario:</h3>
            <p className="text-amber-900 whitespace-pre-wrap">{exercise.content}</p>
          </div>

          {/* Controlling Legal Principle - Expert Level Only */}
          {exercise.level === 'expert' && exercise.controlling_legal_principle && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-indigo-50 to-purple-50 p-5 rounded-lg border-2 border-indigo-300"
            >
              <div className="flex items-center gap-2 mb-2">
                <Scale className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-indigo-900">Controlling Legal Principle</h3>
                <Badge className="bg-orange-100 text-orange-700 text-xs">Expert Challenge</Badge>
              </div>
              <p className="text-sm text-indigo-700 mb-3">
                Identify and apply this principle in your legal argument:
              </p>
              <div className="bg-white/70 px-4 py-3 rounded-lg border border-indigo-200">
                <p className="font-semibold text-indigo-900 text-lg">
                  Principle: {exercise.controlling_legal_principle}
                </p>
              </div>
              <p className="text-xs text-slate-500 mt-2 italic">
                Your analysis should demonstrate how this principle applies to the facts of this case.
              </p>
            </motion.div>
          )}

          {exercise.federal_code_references && exercise.federal_code_references.length > 0 && (
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-5 h-5 text-slate-600" />
                <h3 className="font-semibold text-slate-900">Relevant Federal Code References:</h3>
              </div>
              <ul className="list-disc list-inside space-y-1">
                {exercise.federal_code_references.map((ref, index) => (
                  <li key={index} className="text-slate-700 text-sm">{ref}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-blue-50 p-6 rounded-lg border-l-4 border-blue-500">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-blue-900 mb-2">Your Legal Task:</h3>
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

          {!isCompleted ? (
            <div>
              <label className="block font-semibold text-slate-900 mb-2">Your Legal Argument:</label>
              <p className="text-sm text-slate-600 mb-3">
                Structure your answer using legal reasoning methods (e.g., IRAC: Issue, Rule, Application, Conclusion). 
                Reference relevant federal statutes and explain your analysis thoroughly.
              </p>
              <Textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Issue: Identify the legal issue...
Rule: State the relevant federal law or statute...
Application: Apply the law to the facts...
Conclusion: Draw your legal conclusion..."
                className="min-h-[250px] text-base font-mono"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-green-50 p-6 rounded-lg border-l-4 border-green-500">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-green-900">
                      Your Score: {displayScore}%
                      {finalScore !== null && finalScore !== score && (
                        <span className={`ml-2 text-sm ${finalScore > score ? 'text-green-700' : 'text-red-700'}`}>
                          ({finalScore > score ? '+' : ''}{finalScore - score} after debate)
                        </span>
                      )}
                    </h3>
                  </div>
                  {!showArgumentSection && debateHistory.length === 0 && (
                    <Button
                      onClick={() => setShowArgumentSection(true)}
                      variant="outline"
                      size="sm"
                      className="border-amber-300 text-amber-700 hover:bg-amber-50"
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Challenge This Evaluation
                    </Button>
                  )}
                </div>
                <div className="h-3 bg-green-200 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${displayScore}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full bg-green-600"
                  />
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Your Legal Argument:</h3>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <p className="text-slate-700 whitespace-pre-wrap font-mono text-sm">{answer}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Legal Analysis Feedback:</h3>
                <div className="bg-purple-50 p-4 rounded-lg border-l-4 border-purple-500">
                  <p className="text-slate-700 whitespace-pre-wrap">{feedback}</p>
                </div>
              </div>

              {/* The Counter-Argument Section - Premium Only */}
              {exercise.counter_argument && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <Card className="border-2 border-red-200 bg-gradient-to-br from-red-50 to-orange-50">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-lg text-red-800">
                        <Scale className="w-5 h-5" />
                        The Counter-Argument
                      </CardTitle>
                      <p className="text-sm text-red-600">
                        Consider this opposing legal perspective:
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-white/70 p-4 rounded-lg border border-red-200">
                        <p className="text-slate-700 whitespace-pre-wrap">{exercise.counter_argument}</p>
                      </div>
                      <p className="text-xs text-slate-500 mt-3 italic">
                        Strong legal reasoning anticipates and addresses opposing arguments.
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              <AnimatePresence>
                {showArgumentSection && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <Card className="border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                          <MessageSquare className="w-5 h-5 text-amber-600" />
                          Legal Debate: Challenge the AI's Evaluation
                        </CardTitle>
                        <p className="text-sm text-slate-600">
                          Make a counter-argument if you believe the AI missed important legal points or misunderstood your reasoning. 
                          A strong counter-argument with valid legal basis may improve your score.
                        </p>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <Textarea
                          value={counterArgument}
                          onChange={(e) => setCounterArgument(e.target.value)}
                          placeholder="Your counter-argument:
- Cite specific statutes or case law the AI may have overlooked
- Explain why your reasoning is legally sound
- Point out any flaws in the AI's evaluation
- Provide additional legal authority to support your position"
                          className="min-h-[150px] bg-white"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            onClick={() => {
                              setShowArgumentSection(false);
                              setCounterArgument("");
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={submitCounterArgument}
                            disabled={isDebating || !counterArgument.trim()}
                            className="bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white"
                          >
                            {isDebating ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                AI is considering...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4 mr-2" />
                                Submit Counter-Argument
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {debateHistory.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    Legal Debate Exchange
                  </h3>
                  {debateHistory.map((entry, index) => (
                    <div key={index} className="space-y-3">
                      <Card className="border-l-4 border-blue-500 bg-blue-50">
                        <CardContent className="pt-4">
                          <p className="text-sm font-semibold text-blue-900 mb-2">Your Counter-Argument:</p>
                          <p className="text-slate-700 whitespace-pre-wrap">{entry.studentArgument}</p>
                        </CardContent>
                      </Card>
                      <Card className="border-l-4 border-amber-500 bg-amber-50">
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-semibold text-amber-900">AI Response:</p>
                            {entry.scoreChange !== 0 && (
                              <Badge className={entry.scoreChange > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                                {entry.scoreChange > 0 ? '+' : ''}{entry.scoreChange} points
                              </Badge>
                            )}
                          </div>
                          <p className="text-slate-700 whitespace-pre-wrap">{entry.aiResponse}</p>
                        </CardContent>
                      </Card>
                      {index === debateHistory.length - 1 && (
                        <Button
                          onClick={() => setShowArgumentSection(true)}
                          variant="outline"
                          size="sm"
                          className="w-full border-amber-300 text-amber-700 hover:bg-amber-50"
                        >
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Continue the Debate
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Self Assessment Widget */}
              <SelfAssessmentWidget
                user={user}
                exerciseId={exercise.id}
                exerciseType="legal_reasoning"
              />

              {/* Challenge Grade */}
              <ChallengeGradeForm
                exerciseId={exercise.id}
                exerciseType="legal_reasoning"
                originalScore={displayScore}
                user={user}
              />
            </div>
          )}
        </div>

        <RudyProtocolGuide open={showRudyGuide} onClose={() => setShowRudyGuide(false)} />

        <PaywallModal 
          open={showPaywall} 
          onClose={() => setShowPaywall(false)}
          exercisesUsed={todayExercises}
          dailyLimit={dailyLimit}
          exerciseTitle={exercise.title}
          exerciseContent={exercise.content}
        />

        <DialogFooter>
          {!isCompleted ? (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button 
                onClick={submitAnswer}
                disabled={isSubmitting || !answer.trim()}
                className="bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Evaluating Legal Argument...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Submit Legal Argument
                  </>
                )}
              </Button>
            </>
          ) : (
            <Button onClick={onClose}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}