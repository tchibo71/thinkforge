import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { GraduationCap, Lock, CheckCircle, Circle, ArrowLeft, CreditCard, Star, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { motion } from "framer-motion";

export default function CourseView() {
  const urlParams = new URLSearchParams(window.location.search);
  const courseId = urlParams.get('courseId');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [isPurchasing, setIsPurchasing] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const { data: course, isLoading: courseLoading } = useQuery({
    queryKey: ['course', courseId],
    queryFn: async () => {
      const courses = await base44.entities.Course.filter({ id: courseId });
      return courses[0];
    },
    enabled: !!courseId,
  });

  const { data: lessons = [], isLoading: lessonsLoading } = useQuery({
    queryKey: ['lessons', courseId],
    queryFn: () => base44.entities.Lesson.filter({ course_id: courseId }, 'lesson_number'),
    enabled: !!courseId,
    initialData: [],
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const { data: lessonProgress = [] } = useQuery({
    queryKey: ['lessonProgress', user?.email],
    queryFn: () => user ? base44.entities.LessonProgress.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const hasAccess = subscriptions.some(sub => sub.course_id === courseId && sub.is_active);

  const isLessonAccessible = (lesson) => {
    return lesson.is_free || hasAccess;
  };

  const isLessonCompleted = (lessonId) => {
    return lessonProgress.some(p => p.lesson_id === lessonId && p.completed);
  };

  const handlePurchase = async () => {
    if (!user || !course) return;
    
    setIsPurchasing(true);
    try {
      await base44.entities.Subscription.create({
        user_email: user.email,
        course_id: courseId,
        purchase_date: new Date().toISOString(),
        amount_paid: course.price,
        is_active: true
      });

      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    } catch (error) {
      console.error("Error purchasing course:", error);
    }
    setIsPurchasing(false);
  };

  const completedCount = lessons.filter(l => isLessonCompleted(l.id)).length;
  const progressPercentage = lessons.length > 0 ? (completedCount / lessons.length) * 100 : 0;

  if (courseLoading || lessonsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
          <p className="text-lg text-slate-600">Loading course...</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <GraduationCap className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <h2 className="text-xl font-bold text-slate-900 mb-2">Course Not Found</h2>
            <p className="text-slate-600 mb-4">This course doesn't exist or hasn't been created yet.</p>
            <Button onClick={() => navigate(createPageUrl("Courses"))}>
              Back to Courses
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("Courses"))}
            className="mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Courses
          </Button>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-xl p-8 mb-8">
            <div className="flex items-start gap-6 mb-6 flex-col md:flex-row">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <GraduationCap className="w-10 h-10 text-indigo-600" />
                  <div>
                    <h1 className="text-3xl font-bold text-slate-900">{course.title}</h1>
                    <p className="text-slate-600">{lessons.length} comprehensive lessons</p>
                  </div>
                </div>
                <p className="text-slate-700 mb-4">{course.description}</p>

                {hasAccess ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Your Progress</span>
                      <span className="font-semibold">{completedCount}/{lessons.length} lessons</span>
                    </div>
                    <Progress value={progressPercentage} className="h-3" />
                  </div>
                ) : (
                  <Alert className="bg-gradient-to-r from-amber-50 to-orange-50 border-amber-300">
                    <Star className="w-4 h-4 text-amber-600" />
                    <AlertDescription className="text-amber-900">
                      <strong>Try {course.free_lessons} lessons free!</strong> Purchase full access to unlock all {lessons.length} lessons and support our platform.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              {!hasAccess && (
                <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 w-full md:w-64">
                  <CardContent className="p-6 text-center">
                    <p className="text-sm text-slate-600 mb-2">Unlock Full Course</p>
                    <p className="text-4xl font-bold text-indigo-600 mb-3">${course.price}</p>
                    <Button
                      onClick={handlePurchase}
                      disabled={isPurchasing || !user}
                      className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
                    >
                      {isPurchasing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Purchasing...
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4 mr-2" />
                          Purchase Now
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-slate-500 mt-3">
                      Lifetime access • All lessons
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {lessons.length > 0 ? (
            <div className="space-y-4">
              {lessons.map((lesson, index) => {
                const accessible = isLessonAccessible(lesson);
                const completed = isLessonCompleted(lesson.id);

                return (
                  <motion.div
                    key={lesson.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <Card 
                      className={`transition-all duration-300 ${
                        accessible ? 'cursor-pointer border-2 hover:border-indigo-300 hover:shadow-xl' : 'opacity-70'
                      } ${completed ? 'bg-green-50 border-green-200' : 'bg-white'}`}
                      onClick={() => accessible && navigate(createPageUrl(`LessonView?lessonId=${lesson.id}`))}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold flex-shrink-0 ${
                            completed ? 'bg-green-500 text-white' :
                            accessible ? 'bg-indigo-100 text-indigo-700' :
                            'bg-slate-200 text-slate-500'
                          }`}>
                            {completed ? <CheckCircle className="w-6 h-6" /> : lesson.lesson_number}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h3 className="text-lg font-semibold text-slate-900">{lesson.title}</h3>
                              {lesson.is_free && (
                                <Badge className="bg-green-100 text-green-700 border-green-300">Free</Badge>
                              )}
                              {!accessible && (
                                <Badge className="bg-slate-200 text-slate-700 border-slate-300">
                                  <Lock className="w-3 h-3 mr-1" />
                                  Premium
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-slate-600">
                              Lesson {lesson.lesson_number} • {lesson.exercises?.length || 0} practice exercises
                            </p>
                          </div>

                          {accessible ? (
                            completed ? (
                              <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0" />
                            ) : (
                              <Circle className="w-6 h-6 text-slate-300 flex-shrink-0" />
                            )
                          ) : (
                            <Lock className="w-6 h-6 text-slate-400 flex-shrink-0" />
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl">
              <CardContent className="p-12 text-center">
                <GraduationCap className="w-16 h-16 mx-auto text-slate-300 mb-4" />
                <p className="text-slate-600 text-lg">No lessons available yet for this course.</p>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>
    </div>
  );
}