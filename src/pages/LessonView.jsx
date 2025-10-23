import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ArrowLeft, ArrowRight, CheckCircle, BookOpen } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";

export default function LessonView() {
  const urlParams = new URLSearchParams(window.location.search);
  const lessonId = urlParams.get('lessonId');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [userNotes, setUserNotes] = useState("");
  const [showExercises, setShowExercises] = useState(false);
  const [exerciseAnswers, setExerciseAnswers] = useState({});

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: lesson } = useQuery({
    queryKey: ['lesson', lessonId],
    queryFn: async () => {
      const lessons = await base44.entities.Lesson.filter({ id: lessonId });
      return lessons[0];
    },
    enabled: !!lessonId,
  });

  const { data: course } = useQuery({
    queryKey: ['course', lesson?.course_id],
    queryFn: async () => {
      const courses = await base44.entities.Course.filter({ id: lesson.course_id });
      return courses[0];
    },
    enabled: !!lesson?.course_id,
  });

  const { data: allLessons = [] } = useQuery({
    queryKey: ['lessons', lesson?.course_id],
    queryFn: () => base44.entities.Lesson.filter({ course_id: lesson.course_id }, 'lesson_number'),
    enabled: !!lesson?.course_id,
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

  const currentIndex = allLessons.findIndex(l => l.id === lessonId);
  const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;

  if (!lesson) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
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

          <Card className="bg-white/80 backdrop-blur-sm shadow-xl mb-8">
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
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl mb-8">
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

          <Card className="bg-white/80 backdrop-blur-sm shadow-xl mb-8">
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
    </div>
  );
}