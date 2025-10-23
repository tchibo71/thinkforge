import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ArrowLeft, ArrowRight, CheckCircle, BookOpen, MessageSquare, Send, Loader2, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

export default function LessonView() {
  const urlParams = new URLSearchParams(window.location.search);
  const lessonId = urlParams.get('lessonId');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [userNotes, setUserNotes] = useState("");
  const [exerciseAnswers, setExerciseAnswers] = useState({});
  const [showAITutor, setShowAITutor] = useState(false);
  const [tutorQuestion, setTutorQuestion] = useState("");
  const [tutorHistory, setTutorHistory] = useState([]);
  const [isAskingAI, setIsAskingAI] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const { data: lesson } = useQuery({
    queryKey: ['lesson', lessonId],
    queryFn: async () => {
      const lessons = await base44.entities.Lesson.filter({ id: lessonId });
      return lessons[0];
    },
    enabled: !!lessonId,
  });

  const { data: allLessons = [] } = useQuery({
    queryKey: ['lessons', lesson?.course_id],
    queryFn: () => base44.entities.Lesson.filter({ course_id: lesson.course_id }, 'lesson_number'),
    enabled: !!lesson?.course_id,
    initialData: [],
  });

  const { data: progress } = useQuery({
    queryKey: ['lessonProgress', user?.email, lessonId],
    queryFn: async () => {
      const progs = await base44.entities.LessonProgress.filter({ 
        user_email: user.email,
        lesson_id: lessonId 
      });
      if (progs[0]) {
        setUserNotes(progs[0].notes || "");
      }
      return progs[0];
    },
    enabled: !!user && !!lessonId,
  });

  const markCompleteMutation = useMutation({
    mutationFn: async () => {
      if (progress) {
        return base44.entities.LessonProgress.update(progress.id, {
          completed: true,
          completed_date: new Date().toISOString(),
          notes: userNotes
        });
      } else {
        return base44.entities.LessonProgress.create({
          user_email: user.email,
          lesson_id: lessonId,
          completed: true,
          completed_date: new Date().toISOString(),
          notes: userNotes
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lessonProgress'] });
    },
  });

  const saveNotesMutation = useMutation({
    mutationFn: async () => {
      if (progress) {
        return base44.entities.LessonProgress.update(progress.id, {
          notes: userNotes
        });
      } else {
        return base44.entities.LessonProgress.create({
          user_email: user.email,
          lesson_id: lessonId,
          notes: userNotes,
          completed: false
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lessonProgress'] });
    },
  });

  const askAITutor = async () => {
    if (!tutorQuestion.trim() || !lesson) return;

    setIsAskingAI(true);
    const question = tutorQuestion;
    setTutorQuestion("");

    try {
      const tutorPrompt = `You are an expert logic tutor helping a university student understand a lesson on "${lesson.title}".

Lesson Content:
${lesson.content}

Student's Question:
${question}

Previous Conversation:
${tutorHistory.slice(-4).map(h => `Student: ${h.question}\nTutor: ${h.answer}`).join('\n\n')}

Provide a clear, educational response that:
1. Directly answers their question
2. Uses examples to illustrate concepts
3. Connects to the lesson material
4. Encourages deeper understanding
5. Is friendly and supportive

Keep your response concise but thorough (2-4 paragraphs). Use markdown formatting for clarity.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: tutorPrompt
      });

      setTutorHistory(prev => [...prev, {
        question,
        answer: response
      }]);

    } catch (error) {
      console.error("Error asking AI tutor:", error);
      setTutorHistory(prev => [...prev, {
        question,
        answer: "I apologize, but I'm having trouble responding right now. Please try again or rephrase your question."
      }]);
    }
    
    setIsAskingAI(false);
  };

  const currentIndex = allLessons.findIndex(l => l.id === lessonId);
  const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;

  if (!lesson) return <div className="min-h-screen flex items-center justify-center">
    <p>Loading...</p>
  </div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Button
                variant="ghost"
                onClick={() => navigate(createPageUrl(`CourseView?courseId=${lesson.course_id}`))}
                className="mb-6"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Course
              </Button>

              <Card className="bg-white/80 backdrop-blur-sm shadow-xl mb-6">
                <CardHeader className="border-b bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm opacity-90 mb-1">Lesson {lesson.lesson_number}</p>
                      <CardTitle className="text-2xl">{lesson.title}</CardTitle>
                    </div>
                    {progress?.completed && (
                      <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-lg">
                        <CheckCircle className="w-5 h-5" />
                        <span className="font-medium">Completed</span>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="prose prose-slate max-w-none">
                    <ReactMarkdown>{lesson.content}</ReactMarkdown>
                  </div>
                </CardContent>
              </Card>

              {lesson.exercises && lesson.exercises.length > 0 && (
                <Card className="bg-white/80 backdrop-blur-sm shadow-xl mb-6">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      Practice Exercises ({lesson.exercises.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {lesson.exercises.map((exercise, index) => (
                      <div key={index} className="p-6 bg-slate-50 rounded-lg">
                        <p className="font-semibold text-slate-900 mb-3">
                          {index + 1}. {exercise.question}
                        </p>
                        <Textarea
                          value={exerciseAnswers[index] || ""}
                          onChange={(e) => setExerciseAnswers({...exerciseAnswers, [index]: e.target.value})}
                          placeholder="Your answer..."
                          className="mb-3"
                        />
                        {exerciseAnswers[index] && (
                          <div className="mt-4 p-4 bg-indigo-50 border-l-4 border-indigo-500 rounded">
                            <p className="text-sm font-semibold text-indigo-900 mb-2">Answer:</p>
                            <p className="text-sm text-indigo-800 mb-3">{exercise.answer}</p>
                            <p className="text-sm font-semibold text-indigo-900 mb-2">Explanation:</p>
                            <p className="text-sm text-indigo-800">{exercise.explanation}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card className="bg-white/80 backdrop-blur-sm shadow-xl mb-6">
                <CardHeader>
                  <CardTitle>Your Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={userNotes}
                    onChange={(e) => setUserNotes(e.target.value)}
                    placeholder="Take notes on this lesson..."
                    className="min-h-[120px] mb-4"
                  />
                  <Button
                    onClick={() => saveNotesMutation.mutate()}
                    variant="outline"
                  >
                    Save Notes
                  </Button>
                </CardContent>
              </Card>

              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  onClick={() => prevLesson && navigate(createPageUrl(`LessonView?lessonId=${prevLesson.id}`))}
                  disabled={!prevLesson}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Previous Lesson
                </Button>

                <Button
                  onClick={() => markCompleteMutation.mutate()}
                  disabled={progress?.completed}
                  className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
                >
                  {progress?.completed ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Completed
                    </>
                  ) : (
                    'Mark as Complete'
                  )}
                </Button>

                <Button
                  variant="outline"
                  onClick={() => nextLesson && navigate(createPageUrl(`LessonView?lessonId=${nextLesson.id}`))}
                  disabled={!nextLesson}
                >
                  Next Lesson
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          </div>

          {/* AI Tutor Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <Card className="bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200 shadow-xl">
                <CardHeader className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5" />
                    AI Logic Tutor
                  </CardTitle>
                  <p className="text-sm text-purple-100">Ask questions about this lesson</p>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="space-y-4 mb-4 max-h-[400px] overflow-y-auto">
                    {tutorHistory.length === 0 ? (
                      <div className="text-center py-8">
                        <Sparkles className="w-12 h-12 mx-auto text-purple-300 mb-3" />
                        <p className="text-slate-600 text-sm mb-2">
                          I'm here to help you understand this lesson better!
                        </p>
                        <div className="text-xs text-slate-500 space-y-1">
                          <p>• Ask me to explain difficult concepts</p>
                          <p>• Request examples or clarifications</p>
                          <p>• Get help with practice exercises</p>
                        </div>
                      </div>
                    ) : (
                      tutorHistory.map((entry, index) => (
                        <div key={index} className="space-y-3">
                          <div className="bg-blue-100 rounded-lg p-3 ml-8">
                            <p className="text-sm font-semibold text-blue-900 mb-1">You asked:</p>
                            <p className="text-sm text-blue-800">{entry.question}</p>
                          </div>
                          <div className="bg-white rounded-lg p-3 mr-8 border border-purple-200">
                            <p className="text-sm font-semibold text-purple-900 mb-1">AI Tutor:</p>
                            <div className="text-sm text-slate-700 prose prose-sm max-w-none">
                              <ReactMarkdown>{entry.answer}</ReactMarkdown>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-2">
                    <Textarea
                      value={tutorQuestion}
                      onChange={(e) => setTutorQuestion(e.target.value)}
                      placeholder="Ask me anything about this lesson..."
                      className="min-h-[100px] bg-white"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.ctrlKey) {
                          askAITutor();
                        }
                      }}
                    />
                    <Button
                      onClick={askAITutor}
                      disabled={isAskingAI || !tutorQuestion.trim()}
                      className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
                    >
                      {isAskingAI ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Thinking...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Ask Tutor
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-slate-500 text-center">
                      Press Ctrl+Enter to send
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}