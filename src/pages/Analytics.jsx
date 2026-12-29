import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Award, Target, Brain, Scale, Zap, Calendar } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";
import { motion } from "framer-motion";

export default function Analytics() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: progress = [] } = useQuery({
    queryKey: ['userProgress', user?.email],
    queryFn: () => user ? base44.entities.UserProgress.filter({ user_email: user.email }, '-created_date') : [],
    enabled: !!user,
    initialData: []
  });

  const { data: exercises = [] } = useQuery({
    queryKey: ['exercises'],
    queryFn: () => base44.entities.Exercise.list(),
  });

  const { data: skills = [] } = useQuery({
    queryKey: ['userSkills', user?.email],
    queryFn: () => user ? base44.entities.UserSkills.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: []
  });

  // Score Trend Data
  const scoreTrend = progress.slice(0, 20).reverse().map((p, index) => ({
    exercise: `#${index + 1}`,
    score: p.score || 0,
    date: new Date(p.created_date).toLocaleDateString()
  }));

  // Performance by Type
  const dealProgress = progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'deal_behind_deal');
  const performanceByType = [
    {
      type: "Real Deal",
      count: dealProgress.length,
      avgScore: Math.round(dealProgress.reduce((sum, p) => sum + (p.score || 0), 0) / Math.max(1, dealProgress.length))
    },
    {
      type: "Scenario",
      count: progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'scenario_analysis').length,
      avgScore: Math.round(progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'scenario_analysis')
        .reduce((sum, p) => sum + (p.score || 0), 0) / Math.max(1, progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'scenario_analysis').length))
    },
    {
      type: "Logic",
      count: progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'logic_rules').length,
      avgScore: Math.round(progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'logic_rules')
        .reduce((sum, p) => sum + (p.score || 0), 0) / Math.max(1, progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'logic_rules').length))
    },
    {
      type: "Legal",
      count: progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'legal_reasoning').length,
      avgScore: Math.round(progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'legal_reasoning')
        .reduce((sum, p) => sum + (p.score || 0), 0) / Math.max(1, progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'legal_reasoning').length))
    }
  ];

  // Skill Radar Data
  const radarData = skills.length > 0 ? [
    { skill: "Fallacy Detection", score: skills.reduce((sum, s) => sum + (s.fallacy_detection_score || 0), 0) / skills.length },
    { skill: "IRAC Structure", score: skills.reduce((sum, s) => sum + (s.irac_structure_score || 0), 0) / skills.length },
    { skill: "Coherence", score: skills.reduce((sum, s) => sum + (s.argument_coherence_score || 0), 0) / skills.length },
    { skill: "Critical Analysis", score: skills.reduce((sum, s) => sum + (s.critical_analysis_score || 0), 0) / skills.length }
  ] : [];

  const overallAvgScore = progress.length > 0 
    ? Math.round(progress.reduce((sum, p) => sum + (p.score || 0), 0) / progress.length)
    : 0;

  const improvementRate = progress.length >= 10
    ? Math.round(((progress.slice(0, 5).reduce((sum, p) => sum + (p.score || 0), 0) / 5) - 
                   (progress.slice(-5).reduce((sum, p) => sum + (p.score || 0), 0) / 5)))
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50 p-4 md:p-8 pb-16">
      <div className="max-w-7xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Analytics Dashboard</h1>
          <p className="text-slate-600 text-lg">Deep insights into your reasoning development</p>
        </motion.div>

        {/* Key Metrics */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-purple-500 to-blue-600 text-white shadow-lg">
            <CardContent className="p-6">
              <Target className="w-8 h-8 mb-2" />
              <p className="text-3xl font-bold">{overallAvgScore}%</p>
              <p className="text-sm text-purple-100">Overall Average</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg">
            <CardContent className="p-6">
              <TrendingUp className="w-8 h-8 mb-2" />
              <p className="text-3xl font-bold">{improvementRate > 0 ? '+' : ''}{improvementRate}%</p>
              <p className="text-sm text-green-100">Improvement Rate</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-lg">
            <CardContent className="p-6">
              <Zap className="w-8 h-8 mb-2" />
              <p className="text-3xl font-bold">{progress.length}</p>
              <p className="text-sm text-orange-100">Total Exercises</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-lg">
            <CardContent className="p-6">
              <Calendar className="w-8 h-8 mb-2" />
              <p className="text-3xl font-bold">{user?.current_streak || 0}</p>
              <p className="text-sm text-blue-100">Day Streak</p>
            </CardContent>
          </Card>
        </div>

        {/* Score Trend Chart */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-600" />
              Score Progression (Last 20 Exercises)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scoreTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={scoreTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="exercise" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#8b5cf6" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-slate-500 py-8">Complete exercises to see your progress</p>
            )}
          </CardContent>
        </Card>

        {/* Performance by Type */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-purple-600" />
                Performance by Exercise Type
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={performanceByType}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="type" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="avgScore" fill="#8b5cf6" />
                  <Bar dataKey="count" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 mt-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-purple-500 rounded" />
                  <span>Avg Score</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded" />
                  <span>Count</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-600" />
                Skill Development Radar
              </CardTitle>
            </CardHeader>
            <CardContent>
              {radarData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="skill" />
                    <PolarRadiusAxis domain={[0, 100]} />
                    <Radar name="Skills" dataKey="score" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.6} />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-slate-500 py-8">Complete more exercises to see skill analysis</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Current Skill Levels */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-purple-600" />
              Current Difficulty Levels
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              {skills.map((skill, index) => (
                <div key={skill.id} className="bg-slate-50 p-4 rounded-lg border-2 border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-slate-900 capitalize">
                      {skill.exercise_type.replace(/_/g, ' ')}
                    </h3>
                    <Badge className={
                      skill.current_level === 'beginner' ? 'bg-green-100 text-green-700' :
                      skill.current_level === 'intermediate' ? 'bg-blue-100 text-blue-700' :
                      skill.current_level === 'advanced' ? 'bg-purple-100 text-purple-700' :
                      'bg-orange-100 text-orange-700'
                    }>
                      {skill.current_level}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-600">
                    {skill.total_exercises_completed} exercises completed
                  </p>
                  <p className="text-sm text-slate-600">
                    {skill.consecutive_high_scores} high scores in a row
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}