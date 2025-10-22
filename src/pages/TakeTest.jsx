import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Clock, Send, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { motion, AnimatePresence } from "framer-motion";

export default function TakeTest() {
  const urlParams = new URLSearchParams(window.location.search);
  const testId = urlParams.get('testId');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [user, setUser] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: test, isLoading } = useQuery({
    queryKey: ['test', testId],
    queryFn: async () => {
      const tests = await base44.entities.Test.filter({ id: testId });
      return tests[0];
    },
    enabled: !!testId,
  });

  useEffect(() => {
    if (test?.time_limit) {
      setTimeRemaining(test.time_limit * 60);
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleSubmit(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [test]);

  const handleAnswer = (questionIndex, answer) => {
    setAnswers(prev => ({ ...prev, [questionIndex]: answer }));
  };

  const gradeEssay = async (question, userAnswer) => {
    const prompt = `You are grading an essay answer for a critical thinking test.

Question: ${question.question_text}

Student's Answer:
${userAnswer}

Correct Answer (for reference):
${question.correct_answer}

Key Points to Look For:
${question.explanation}

Grade this answer on a scale of 0-${question.points} points. Award full points for excellent answers that demonstrate deep understanding, partial credit for answers that show some understanding but lack depth or miss key points, and zero points for incorrect or irrelevant answers.

Return your response as JSON:
{
  "points_earned": <number between 0 and ${question.points}>,
  "feedback": "<brief explanation of the grade>"
}`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          points_earned: { type: "number" },
          feedback: { type: "string" }
        }
      }
    });

    return result;
  };

  const handleSubmit = async (autoSubmit = false) => {
    if (!user || !test) return;

    setIsSubmitting(true);
    try {
      const timeTaken = Math.round((Date.now() - startTime) / 60000);
      const gradedAnswers = [];
      let totalScore = 0;

      for (let i = 0; i < test.questions.length; i++) {
        const question = test.questions[i];
        const userAnswer = answers[i] || '';

        if (question.question_type === 'essay') {
          if (userAnswer.trim()) {
            const grading = await gradeEssay(question, userAnswer);
            gradedAnswers.push({
              question_index: i,
              user_answer: userAnswer,
              is_correct: grading.points_earned === question.points,
              points_earned: grading.points_earned,
              ai_feedback: grading.feedback
            });
            totalScore += grading.points_earned;
          } else {
            gradedAnswers.push({
              question_index: i,
              user_answer: '',
              is_correct: false,
              points_earned: 0
            });
          }
        } else {
          const isCorrect = userAnswer === question.correct_answer;
          const pointsEarned = isCorrect ? question.points : 0;
          gradedAnswers.push({
            question_index: i,
            user_answer: userAnswer,
            is_correct: isCorrect,
            points_earned: pointsEarned
          });
          totalScore += pointsEarned;
        }
      }

      const percentage = (totalScore / test.total_points) * 100;

      const attempt = await base44.entities.TestAttempt.create({
        user_email: user.email,
        test_id: testId,
        answers: gradedAnswers,
        score: totalScore,
        percentage: percentage,
        time_taken: timeTaken,
        completed: true
      });

      queryClient.invalidateQueries({ queryKey: ['testAttempts'] });
      navigate(createPageUrl(`TestResults?attemptId=${attempt.id}`));
    } catch (error) {
      console.error("Error submitting test:", error);
    }
    setIsSubmitting(false);
  };

  if (isLoading || !test) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Loading test...</p>
        </div>
      </div>
    );
  }

  const currentQuestion = test.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / test.questions.length) * 100;
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = test.questions.length - answeredCount;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{test.title}</h1>
              <p className="text-slate-600">Question {currentQuestionIndex + 1} of {test.questions.length}</p>
            </div>
            {timeRemaining !== null && (
              <div className="flex items-center gap-2 text-lg font-semibold">
                <Clock className={`w-5 h-5 ${timeRemaining < 300 ? 'text-red-600' : 'text-indigo-600'}`} />
                <span className={timeRemaining < 300 ? 'text-red-600' : 'text-slate-900'}>
                  {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                </span>
              </div>
            )}
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestionIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="shadow-xl">
              <CardHeader>
                <CardTitle className="text-xl">
                  {currentQuestion.question_text}
                </CardTitle>
                <div className="flex items-center gap-4 text-sm text-slate-600 mt-2">
                  <span className="font-medium">
                    {currentQuestion.question_type === 'multiple_choice' ? 'Multiple Choice' :
                     currentQuestion.question_type === 'true_false' ? 'True/False' : 'Essay'}
                  </span>
                  <span>•</span>
                  <span>{currentQuestion.points} {currentQuestion.points === 1 ? 'point' : 'points'}</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {currentQuestion.question_type === 'multiple_choice' && (
                  <RadioGroup
                    value={answers[currentQuestionIndex] || ''}
                    onValueChange={(value) => handleAnswer(currentQuestionIndex, value)}
                  >
                    {currentQuestion.options.map((option, index) => (
                      <div key={index} className="flex items-center space-x-3 p-4 rounded-lg hover:bg-slate-50 cursor-pointer border-2 border-transparent has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50">
                        <RadioGroupItem value={option} id={`q${currentQuestionIndex}-opt${index}`} />
                        <Label htmlFor={`q${currentQuestionIndex}-opt${index}`} className="flex-1 cursor-pointer">
                          {option}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}

                {currentQuestion.question_type === 'true_false' && (
                  <RadioGroup
                    value={answers[currentQuestionIndex] || ''}
                    onValueChange={(value) => handleAnswer(currentQuestionIndex, value)}
                  >
                    {['True', 'False'].map((option) => (
                      <div key={option} className="flex items-center space-x-3 p-4 rounded-lg hover:bg-slate-50 cursor-pointer border-2 border-transparent has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50">
                        <RadioGroupItem value={option} id={`q${currentQuestionIndex}-${option}`} />
                        <Label htmlFor={`q${currentQuestionIndex}-${option}`} className="flex-1 cursor-pointer text-lg">
                          {option}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}

                {currentQuestion.question_type === 'essay' && (
                  <div>
                    <Textarea
                      value={answers[currentQuestionIndex] || ''}
                      onChange={(e) => handleAnswer(currentQuestionIndex, e.target.value)}
                      placeholder="Type your answer here. Be thorough and explain your reasoning..."
                      className="min-h-[250px] text-base"
                    />
                    <p className="text-sm text-slate-500 mt-2">
                      Essay answers are graded by AI based on depth of understanding and key points covered.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center justify-between mt-6">
          <Button
            variant="outline"
            onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
            disabled={currentQuestionIndex === 0}
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>

          <div className="text-center">
            <p className="text-sm text-slate-600">
              Answered: {answeredCount} | Remaining: {unansweredCount}
            </p>
          </div>

          {currentQuestionIndex < test.questions.length - 1 ? (
            <Button
              onClick={() => setCurrentQuestionIndex(prev => Math.min(test.questions.length - 1, prev + 1))}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={() => handleSubmit(false)}
              disabled={isSubmitting}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Grading...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit Test
                </>
              )}
            </Button>
          )}
        </div>

        {unansweredCount > 0 && currentQuestionIndex === test.questions.length - 1 && (
          <Alert className="mt-6 bg-amber-50 border-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              You have {unansweredCount} unanswered {unansweredCount === 1 ? 'question' : 'questions'}. 
              You can go back to answer them before submitting.
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}