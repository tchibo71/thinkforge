import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, TrendingUp, Award, Calendar, Brain, Target, Scale, Handshake } from "lucide-react";
import LogicProgressSection from "../components/logic/LogicProgressSection";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function Progress() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: progress = [] } = useQuery({
    queryKey: ['userProgress', user?.email],
    queryFn: () => user ? base44.entities.UserProgress.filter({ user_email: user.email }, '-created_date') : [],
    enabled: !!user,
  });

  const { data: exercises = [] } = useQuery({
    queryKey: ['exercises'],
    queryFn: () => base44.entities.Exercise.list(),
  });

  const scenarioProgress = progress.filter(p => {
    const ex = exercises.find(e => e.id === p.exercise_id);
    return ex?.type === 'scenario_analysis';
  });

  const logicProgress = progress.filter(p => {
    const ex = exercises.find(e => e.id === p.exercise_id);
    return ex?.type === 'logic_rules';
  });

  const legalProgress = progress.filter(p => {
    const ex = exercises.find(e => e.id === p.exercise_id);
    return ex?.type === 'legal_reasoning';
  });

  const dealProgress = progress.filter(p => {
    const ex = exercises.find(e => e.id === p.exercise_id);
    return ex?.type === 'deal_behind_deal';
  });

  const avgScore = progress.length > 0 
    ? Math.round(progress.reduce((sum, p) => sum + (p.score || 0), 0) / progress.length)
    : 0;

  const chartData = progress.slice(0, 10).reverse().map((p, index) => ({
    name: `#${index + 1}`,
    score: p.score || 0,
  }));

  const levelCounts = {
    beginner: 0,
    intermediate: 0,
    advanced: 0,
    expert: 0
  };

  progress.forEach(p => {
    const ex = exercises.find(e => e.id === p.exercise_id);
    if (ex) {
      levelCounts[ex.level]++;
    }
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50 p-4 md:p-8 pb-16">
      <div className="max-w-6xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <BookOpen className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900">My Progress</h1>
              <p className="text-slate-600">Track your learning journey</p>
            </div>
          </div>
        </motion.div>

        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-purple-500 to-blue-600 text-white shadow-lg">
            <CardHeader>
              <CardTitle className="text-white text-sm font-medium">Total Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{progress.length}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg">
            <CardHeader>
              <CardTitle className="text-white text-sm font-medium">Average Score</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{avgScore}%</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-lg">
            <CardHeader>
              <CardTitle className="text-white text-sm font-medium flex items-center gap-2">
                <Brain className="w-4 h-4" />
                Scenarios
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{scenarioProgress.length}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-pink-600 text-white shadow-lg">
            <CardHeader>
              <CardTitle className="text-white text-sm font-medium flex items-center gap-2">
                <Target className="w-4 h-4" />
                Logic Rules
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{logicProgress.length}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-600 to-orange-700 text-white shadow-lg">
            <CardHeader>
              <CardTitle className="text-white text-sm font-medium flex items-center gap-2">
                <Scale className="w-4 h-4" />
                Legal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{legalProgress.length}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-teal-600 to-emerald-700 text-white shadow-lg">
            <CardHeader>
              <CardTitle className="text-white text-sm font-medium flex items-center gap-2">
                <Handshake className="w-4 h-4" />
                Real Deal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{dealProgress.length}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Score Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#8b5cf6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-slate-500 py-8">Complete exercises to see your progress</p>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                Level Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(levelCounts).map(([level, count]) => (
                  <div key={level} className="flex items-center justify-between">
                    <span className="font-medium capitalize">{level}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-purple-500 to-blue-600"
                          style={{ width: `${progress.length > 0 ? (count / progress.length) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold w-8">{count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {progress.slice(0, 10).map((p) => {
                const ex = exercises.find(e => e.id === p.exercise_id);
                if (!ex) return null;

                return (
                  <div key={p.id} className="flex items-start justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary" className={
                          ex.level === 'beginner' ? 'bg-green-100 text-green-700' :
                          ex.level === 'intermediate' ? 'bg-blue-100 text-blue-700' :
                          ex.level === 'advanced' ? 'bg-purple-100 text-purple-700' :
                          'bg-orange-100 text-orange-700'
                        }>
                          {ex.level}
                        </Badge>
                        <Badge variant="outline">
                          {ex.type === 'scenario_analysis' ? 'Scenario' : 
                           ex.type === 'logic_rules' ? 'Logic' :
                           ex.type === 'deal_behind_deal' ? 'Real Deal' : 'Legal'}
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-slate-900 mb-1">{ex.title}</h3>
                      <p className="text-sm text-slate-600">
                        {format(new Date(p.created_date), 'MMM d, yyyy • h:mm a')}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className={`text-2xl font-bold ${
                        p.score >= 80 ? 'text-green-600' :
                        p.score >= 60 ? 'text-blue-600' :
                        p.score >= 40 ? 'text-orange-600' :
                        'text-red-600'
                      }`}>
                        {p.score}%
                      </div>
                    </div>
                  </div>
                );
              })}
              {progress.length === 0 && (
                <p className="text-center text-slate-500 py-8">No activity yet. Start practicing!</p>
              )}
            </div>
          </CardContent>
        </Card>

        <LogicProgressSection user={user} />
      </div>
    </div>
  );
}