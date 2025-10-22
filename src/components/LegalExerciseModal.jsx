import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Loader2, Send, CheckCircle2, BookOpen } from "lucide-react";
import { motion } from "framer-motion";

export default function LegalExerciseModal({ exercise, progress, onClose, user }) {
  const [answer, setAnswer] = useState(progress?.user_answer || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(progress?.ai_feedback || null);
  const [score, setScore] = useState(progress?.score || null);
  const queryClient = useQueryClient();

  const submitAnswer = async () => {
    if (!answer.trim() || !user) return;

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
            <h3 className="font-semibold text-blue-900 mb-2">Your Legal Task:</h3>
            <p className="text-blue-800">{exercise.question}</p>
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