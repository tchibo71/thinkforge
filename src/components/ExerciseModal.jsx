
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query"; // Added useQuery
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
import { Loader2, Send, CheckCircle2, Lock, Sparkles } from "lucide-react"; // Added Lock, Sparkles
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom"; // Assuming react-router-dom for Link

// Placeholder for createPageUrl, replace with your actual routing utility if different
const createPageUrl = (pageName) => `/${pageName.toLowerCase()}`;

export default function ExerciseModal({ exercise, progress, onClose, user }) {
  const [answer, setAnswer] = useState(progress?.user_answer || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(progress?.ai_feedback || null);
  const [score, setScore] = useState(progress?.score || null);
  const [showSubscriptionPrompt, setShowSubscriptionPrompt] = useState(false); // New state
  const queryClient = useQueryClient();

  // New useQuery hook for fetching subscriptions
  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email, status: 'active' }) : [],
    enabled: !!user,
    initialData: [],
  });

  // New function to check if the user has access based on subscriptions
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

  const submitAnswer = async () => {
    if (!answer.trim() || !user) return;

    // Check if user has access through subscription
    if (!hasAccess()) {
      setShowSubscriptionPrompt(true);
      return;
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

  const isCompleted = progress?.completed || score !== null;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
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
            <h3 className="font-semibold text-blue-900 mb-2">Your Task:</h3>
            <p className="text-blue-800">{exercise.question}</p>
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
            <div>
              <label className="block font-semibold text-slate-900 mb-2">Your Answer:</label>
              <Textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Think through the scenario carefully. Consider all angles, identify assumptions, evaluate evidence, and explain your reasoning..."
                className="min-h-[200px] text-base"
              />
            </div>
          ) : (
            <div className="space-y-4">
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
            </div>
          )}
        </div>

        <DialogFooter>
          {!isCompleted ? (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button 
                onClick={submitAnswer}
                disabled={isSubmitting || !answer.trim()}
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
            <Button onClick={onClose}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
