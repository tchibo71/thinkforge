import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Target, Flame, Award, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

const achievementIcons = {
  first_exercise: Trophy,
  "10_exercises": Target,
  "50_exercises": Award,
  "100_exercises": Award,
  perfect_score: Trophy,
  "5_perfect_scores": Trophy,
  expert_level_unlocked: TrendingUp,
  streak_7_days: Flame,
  streak_30_days: Flame
};

export default function GamificationDisplay({ user }) {
  const { data: achievements = [] } = useQuery({
    queryKey: ['achievements', user?.email],
    queryFn: () => user ? base44.entities.Achievement.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: []
  });

  const { data: userProgress = [] } = useQuery({
    queryKey: ['userProgress', user?.email],
    queryFn: () => user ? base44.entities.UserProgress.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: []
  });

  const stats = {
    exercisesCompleted: userProgress.length,
    avgScore: userProgress.length > 0 
      ? Math.round(userProgress.reduce((sum, p) => sum + (p.score || 0), 0) / userProgress.length)
      : 0,
    perfectScores: userProgress.filter(p => p.score === 100).length,
    currentStreak: user?.current_streak || 0
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="bg-gradient-to-br from-purple-500 to-blue-600 text-white border-none">
          <CardContent className="p-4 text-center">
            <Target className="w-8 h-8 mx-auto mb-2" />
            <p className="text-2xl font-bold">{stats.exercisesCompleted}</p>
            <p className="text-xs text-purple-100">Exercises</p>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
      >
        <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white border-none">
          <CardContent className="p-4 text-center">
            <TrendingUp className="w-8 h-8 mx-auto mb-2" />
            <p className="text-2xl font-bold">{stats.avgScore}%</p>
            <p className="text-xs text-green-100">Avg Score</p>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="bg-gradient-to-br from-yellow-500 to-orange-600 text-white border-none">
          <CardContent className="p-4 text-center">
            <Trophy className="w-8 h-8 mx-auto mb-2" />
            <p className="text-2xl font-bold">{stats.perfectScores}</p>
            <p className="text-xs text-yellow-100">Perfect Scores</p>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.4 }}
      >
        <Card className="bg-gradient-to-br from-red-500 to-pink-600 text-white border-none">
          <CardContent className="p-4 text-center">
            <Flame className="w-8 h-8 mx-auto mb-2" />
            <p className="text-2xl font-bold">{stats.currentStreak}</p>
            <p className="text-xs text-red-100">Day Streak</p>
          </CardContent>
        </Card>
      </motion.div>

      {achievements.length > 0 && (
        <Card className="col-span-2 md:col-span-4 bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-5 h-5 text-purple-600" />
              <h3 className="font-semibold text-slate-900">Recent Achievements</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {achievements.slice(0, 10).map((achievement, index) => {
                const Icon = achievementIcons[achievement.achievement_type] || Trophy;
                return (
                  <Badge
                    key={achievement.id}
                    className="bg-gradient-to-r from-purple-500 to-blue-600 text-white"
                  >
                    <Icon className="w-3 h-3 mr-1" />
                    {achievement.achievement_type.replace(/_/g, ' ')}
                  </Badge>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}