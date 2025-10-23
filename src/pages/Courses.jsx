import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { GraduationCap, Lock, Unlock, CheckCircle, Sparkles, Loader2, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import GenerateCourseDialog from "../components/GenerateCourseDialog";

export default function Courses() {
  const [user, setUser] = useState(null);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const { data: courses = [], isLoading: coursesLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: () => base44.entities.Course.list(),
    initialData: [],
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const { data: lessons = [] } = useQuery({
    queryKey: ['lessons'],
    queryFn: () => base44.entities.Lesson.list(),
    initialData: [],
  });

  const { data: lessonProgress = [] } = useQuery({
    queryKey: ['lessonProgress', user?.email],
    queryFn: () => user ? base44.entities.LessonProgress.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: [],
  });

  const deleteAllCourses = async () => {
    if (!window.confirm('Delete ALL courses and lessons? This cannot be undone!')) return;
    
    setIsDeleting(true);
    try {
      // Delete all lessons first
      for (const lesson of lessons) {
        await base44.entities.Lesson.delete(lesson.id);
      }
      
      // Delete all courses
      for (const course of courses) {
        await base44.entities.Course.delete(course.id);
      }

      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['lessons'] });
    } catch (error) {
      console.error("Error deleting courses:", error);
    }
    setIsDeleting(false);
  };

  const hasAccess = (courseId) => {
    return subscriptions.some(sub => sub.course_id === courseId && sub.is_active);
  };

  const getCourseProgress = (courseId) => {
    const courseLessons = lessons.filter(l => l.course_id === courseId);
    const completed = courseLessons.filter(l => 
      lessonProgress.some(p => p.lesson_id === l.id && p.completed)
    ).length;
    return {
      completed,
      total: courseLessons.length,
      percentage: courseLessons.length > 0 ? (completed / courseLessons.length) * 100 : 0
    };
  };

  if (coursesLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
          <p className="text-lg text-slate-600">Loading courses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-slate-900">University Logic Course</h1>
                <p className="text-slate-600">Master formal logic and critical reasoning</p>
              </div>
            </div>
            {user?.role === 'admin' && (
              <div className="flex gap-2">
                <Button
                  onClick={deleteAllCourses}
                  disabled={isDeleting}
                  variant="destructive"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete All
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => setShowGenerateDialog(true)}
                  className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Build Course
                </Button>
              </div>
            )}
          </div>
        </motion.div>

        {courses.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course, index) => {
              const progress = getCourseProgress(course.id);
              const userHasAccess = hasAccess(course.id);
              const courseLessons = lessons.filter(l => l.course_id === course.id).sort((a, b) => a.lesson_number - b.lesson_number);

              return (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-xl transition-all duration-300 border-2 hover:border-indigo-300 bg-white/80 backdrop-blur-sm">
                    <CardHeader>
                      <div className="flex items-start justify-between mb-3">
                        <Badge className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                          {courseLessons.length} Lessons
                        </Badge>
                        {userHasAccess ? (
                          <Badge className="bg-green-100 text-green-700 border-green-200">
                            <Unlock className="w-3 h-3 mr-1" />
                            Full Access
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                            <Lock className="w-3 h-3 mr-1" />
                            {course.free_lessons} Free
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-xl">{course.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-slate-600 line-clamp-3">
                        {course.description}
                      </p>

                      {userHasAccess && progress.total > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-600">Progress</span>
                            <span className="font-semibold">{progress.completed}/{progress.total}</span>
                          </div>
                          <Progress value={progress.percentage} className="h-2" />
                        </div>
                      )}

                      <div className="pt-4 border-t flex items-center justify-between">
                        <div>
                          {userHasAccess ? (
                            <p className="text-sm text-green-600 font-medium flex items-center gap-1">
                              <CheckCircle className="w-4 h-4" />
                              Enrolled
                            </p>
                          ) : (
                            <div>
                              <p className="text-2xl font-bold text-indigo-600">${course.price}</p>
                              <p className="text-xs text-slate-500">One-time payment</p>
                            </div>
                          )}
                        </div>
                        <Link to={createPageUrl(`CourseView?courseId=${course.id}`)}>
                          <Button className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white">
                            {userHasAccess ? 'Continue' : 'View Course'}
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-xl p-12 max-w-2xl mx-auto">
              <GraduationCap className="w-20 h-20 mx-auto text-indigo-300 mb-6" />
              <h2 className="text-2xl font-bold text-slate-900 mb-3">No Logic Course Available</h2>
              <p className="text-slate-600 text-lg mb-6">
                Click "Build Course" to create the comprehensive 40-lesson logic course.
              </p>
              {user?.role === 'admin' ? (
                <Button 
                  onClick={() => setShowGenerateDialog(true)}
                  size="lg"
                  className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
                >
                  <Sparkles className="w-5 h-5 mr-2" />
                  Build Logic Course Now
                </Button>
              ) : (
                <p className="text-slate-500">Please contact an administrator to create the course.</p>
              )}
            </div>
          </motion.div>
        )}

        {showGenerateDialog && (
          <GenerateCourseDialog onClose={() => setShowGenerateDialog(false)} />
        )}
      </div>
    </div>
  );
}