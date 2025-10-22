import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { CheckCircle2, XCircle, Award, Clock, Target, ArrowLeft, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function TestResults() {
  const urlParams = new URLSearchParams(window.location.search);
  const attemptId = urlParams.get('attemptId');

  const { data: attempt, isLoading: attemptLoading } = useQuery({
    queryKey: ['testAttempt', attemptId],
    queryFn: async () => {
      const attempts = await base44.entities.TestAttempt.filter({ id: attemptId });
      return attempts[0];
    },
    enabled: !!attemptId,
  });

  const { data: test, isLoading: testLoading } = useQuery({
    queryKey: ['test', attempt?.test_id],
    queryFn: async () => {
      const tests = await base44.entities.Test.filter({ id: attempt.test_id });
      return tests[0];
    },
    enabled: !!attempt?.test_id,
  });

  if (attemptLoading || testLoading || !attempt || !test) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Loading results...</p>
        </div>
      </div>
    );
  }

  const correctCount = attempt.answers.filter(a => a.is_correct).length;
  const incorrectCount = attempt.answers.filter(a => !a.is_correct).length;
  const percentage = attempt.percentage;

  const getGradeBadge = () => {
    if (percentage >= 90) return { label: 'A', color: 'bg-green-100 text-green-700 border-green-200' };
    if (percentage >= 80) return { label: 'B', color: 'bg-blue-100 text-blue-700 border-blue-200' };
    if (percentage >= 70) return { label: 'C', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' };
    if (percentage >= 60) return { label: 'D', color: 'bg-orange-100 text-orange-700 border-orange-200' };
    return { label: 'F', color: 'bg-red-100 text-red-700 border-red-200' };
  };

  const grade = getGradeBadge();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <Link to={createPageUrl("Tests")}>
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Tests
          </Button>
        </Link>

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-none shadow-2xl">
            <CardContent className="p-8">
              <div className="text-center mb-6">
                <Award className="w-16 h-16 mx-auto mb-4" />
                <h1 className="text-3xl font-bold mb-2">{test.title}</h1>
                <p className="text-indigo-100">Test Completed</p>
              </div>

              <div className="grid md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-4xl font-bold mb-1">{Math.round(percentage)}%</div>
                  <div className="text-indigo-100 text-sm">Score</div>
                </div>
                <div className="text-center">
                  <Badge className={`${grade.color} border text-2xl px-4 py-2`}>
                    {grade.label}
                  </Badge>
                  <div className="text-indigo-100 text-sm mt-2">Grade</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold mb-1">{attempt.score}</div>
                  <div className="text-indigo-100 text-sm">of {test.total_points} points</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold mb-1">{attempt.time_taken}</div>
                  <div className="text-indigo-100 text-sm">minutes</div>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between mb-2 text-sm">
                  <span className="text-indigo-100">Performance</span>
                  <span>{correctCount} / {test.questions.length} correct</span>
                </div>
                <Progress value={percentage} className="h-3 bg-indigo-400" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="w-5 h-5" />
                Correct Answers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-green-700">{correctCount}</div>
              <p className="text-slate-600 mt-1">{Math.round((correctCount / test.questions.length) * 100)}% of questions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-700">
                <XCircle className="w-5 h-5" />
                Incorrect Answers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-red-700">{incorrectCount}</div>
              <p className="text-slate-600 mt-1">{Math.round((incorrectCount / test.questions.length) * 100)}% of questions</p>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl">Detailed Review</CardTitle>
            <p className="text-slate-600">Review all questions, your answers, and explanations</p>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="space-y-4">
              {test.questions.map((question, index) => {
                const answer = attempt.answers.find(a => a.question_index === index);
                const isCorrect = answer?.is_correct;
                const pointsEarned = answer?.points_earned || 0;

                return (
                  <AccordionItem key={index} value={`question-${index}`} className="border rounded-lg">
                    <AccordionTrigger className="px-6 hover:no-underline hover:bg-slate-50">
                      <div className="flex items-center justify-between w-full pr-4">
                        <div className="flex items-center gap-3">
                          {isCorrect ? (
                            <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                          ) : pointsEarned > 0 ? (
                            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                          )}
                          <span className="font-medium text-left">Question {index + 1}</span>
                        </div>
                        <Badge className={
                          isCorrect ? 'bg-green-100 text-green-700' :
                          pointsEarned > 0 ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }>
                          {pointsEarned} / {question.points} pts
                        </Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="space-y-4 mt-4">
                        <div>
                          <p className="font-semibold text-slate-900 mb-2">{question.question_text}</p>
                          <Badge variant="outline" className="text-xs">
                            {question.question_type === 'multiple_choice' ? 'Multiple Choice' :
                             question.question_type === 'true_false' ? 'True/False' : 'Essay'}
                          </Badge>
                        </div>

                        {question.question_type !== 'essay' && (
                          <>
                            <div className="bg-slate-50 p-4 rounded-lg">
                              <p className="text-sm font-medium text-slate-700 mb-2">Your Answer:</p>
                              <p className={`font-medium ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                                {answer?.user_answer || 'No answer provided'}
                              </p>
                            </div>

                            {!isCorrect && (
                              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                                <p className="text-sm font-medium text-green-800 mb-2">Correct Answer:</p>
                                <p className="font-medium text-green-700">{question.correct_answer}</p>
                              </div>
                            )}
                          </>
                        )}

                        {question.question_type === 'essay' && (
                          <>
                            <div className="bg-slate-50 p-4 rounded-lg">
                              <p className="text-sm font-medium text-slate-700 mb-2">Your Answer:</p>
                              <p className="text-slate-900 whitespace-pre-wrap">
                                {answer?.user_answer || 'No answer provided'}
                              </p>
                            </div>

                            {answer?.ai_feedback && (
                              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                <p className="text-sm font-medium text-blue-800 mb-2">AI Feedback:</p>
                                <p className="text-blue-900">{answer.ai_feedback}</p>
                              </div>
                            )}

                            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                              <p className="text-sm font-medium text-green-800 mb-2">Model Answer:</p>
                              <p className="text-green-900 whitespace-pre-wrap">{question.correct_answer}</p>
                            </div>
                          </>
                        )}

                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <p className="text-sm font-medium text-purple-800 mb-2">Explanation:</p>
                          <p className="text-purple-900 whitespace-pre-wrap">{question.explanation}</p>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </CardContent>
        </Card>

        <div className="mt-8 flex justify-center gap-4">
          <Link to={createPageUrl("Tests")}>
            <Button variant="outline" size="lg">
              Back to Tests
            </Button>
          </Link>
          <Link to={createPageUrl(`TakeTest?testId=${test.id}`)}>
            <Button size="lg" className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white">
              Retake Test
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}