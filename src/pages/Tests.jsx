import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ClipboardCheck, Brain, Target, Scale, Sparkles, TrendingUp, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

import GenerateTestDialog from "../components/GenerateTestDialog";
import BulkGenerateTestsDialog from "../components/BulkGenerateTestsDialog";

const typeIcons = {
  scenario_analysis: Brain,
  logic_rules: Target,
  legal_reasoning: Scale
};

const typeLabels = {
  scenario_analysis: "Scenario Analysis",
  logic_rules: "Logic Rules",
  legal_reasoning: "Legal Reasoning"
};

const levelColors = {
  beginner: "bg-green-100 text-green-700 border-green-200",
  intermediate: "bg-blue-100 text-blue-700 border-blue-200",
  advanced: "bg-purple-100 text-purple-700 border-purple-200",
  expert: "bg-orange-100 text-orange-700 border-orange-200"
};

export default function Tests() {
  const [selectedType, setSelectedType] = useState("scenario_analysis");
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showBulkDialog, setShowBulkDialog] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: tests = [] } = useQuery({
    queryKey: ['tests', selectedType],
    queryFn: () => base44.entities.Test.filter({ type: selectedType }),
  });

  const { data: attempts = [] } = useQuery({
    queryKey: ['testAttempts', user?.email],
    queryFn: () => user ? base44.entities.TestAttempt.filter({ user_email: user.email }) : [],
    enabled: !!user,
  });

  const getTestAttempt = (testId) => {
    const testAttempts = attempts.filter(a => a.test_id === testId && a.completed);
    if (testAttempts.length === 0) return null;
    return testAttempts.reduce((best, current) => 
      current.percentage > best.percentage ? current : best
    );
  };

  const avgScore = attempts.filter(a => a.completed).length > 0
    ? Math.round(attempts.filter(a => a.completed).reduce((sum, a) => sum + a.percentage, 0) / attempts.filter(a => a.completed).length)
    : 0;

  const testsByLevel = {
    beginner: tests.filter(t => t.level === 'beginner'),
    intermediate: tests.filter(t => t.level === 'intermediate'),
    advanced: tests.filter(t => t.level === 'advanced'),
    expert: tests.filter(t => t.level === 'expert')
  };

  const TypeIcon = typeIcons[selectedType];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <ClipboardCheck className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Knowledge Tests</h1>
              <p className="text-slate-600">Assess your mastery with comprehensive exams</p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-white/90">Tests Completed</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{attempts.filter(a => a.completed).length}</p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white border-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-white/90">Average Score</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{avgScore}%</p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-amber-500 to-orange-600 text-white border-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-white/90">Available Tests</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{tests.length}</p>
              </CardContent>
            </Card>
          </div>
        </motion.div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <Tabs value={selectedType} onValueChange={setSelectedType} className="w-full md:w-auto">
            <TabsList className="grid grid-cols-3 w-full md:w-auto bg-white shadow-md">
              <TabsTrigger value="scenario_analysis" className="data-[state=active]:bg-purple-100">
                <Brain className="w-4 h-4 mr-2" />
                Scenarios
              </TabsTrigger>
              <TabsTrigger value="logic_rules" className="data-[state=active]:bg-blue-100">
                <Target className="w-4 h-4 mr-2" />
                Logic
              </TabsTrigger>
              <TabsTrigger value="legal_reasoning" className="data-[state=active]:bg-amber-100">
                <Scale className="w-4 h-4 mr-2" />
                Legal
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex gap-2 w-full md:w-auto">
            <Button 
              onClick={() => setShowBulkDialog(true)}
              variant="outline"
              className="flex-1 md:flex-none"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Bulk Generate
            </Button>
            <Button 
              onClick={() => setShowGenerateDialog(true)}
              className="flex-1 md:flex-none bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Test
            </Button>
          </div>
        </div>

        {['beginner', 'intermediate', 'advanced', 'expert'].map((level) => {
          const levelTests = testsByLevel[level];
          if (levelTests.length === 0) return null;

          return (
            <div key={level} className="mb-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-4 capitalize flex items-center gap-2">
                <Badge className={`${levelColors[level]} border text-base px-3 py-1`}>
                  {level}
                </Badge>
                <span className="text-slate-500 text-lg font-normal">({levelTests.length} tests)</span>
              </h2>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {levelTests.map((test, index) => {
                  const attempt = getTestAttempt(test.id);
                  const questionCount = test.questions?.length || 0;
                  
                  return (
                    <motion.div
                      key={test.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="hover:shadow-xl transition-all duration-300 border-2 hover:border-indigo-300 bg-white/80 backdrop-blur-sm">
                        <CardHeader>
                          <div className="flex items-start justify-between mb-2">
                            <TypeIcon className="w-6 h-6 text-indigo-600" />
                            {attempt && (
                              <Badge className={
                                attempt.percentage >= 90 ? 'bg-green-100 text-green-700' :
                                attempt.percentage >= 80 ? 'bg-blue-100 text-blue-700' :
                                attempt.percentage >= 70 ? 'bg-yellow-100 text-yellow-700' :
                                'bg-red-100 text-red-700'
                              }>
                                Best: {Math.round(attempt.percentage)}%
                              </Badge>
                            )}
                          </div>
                          <CardTitle className="text-lg">{test.title}</CardTitle>
                          <CardDescription>
                            {questionCount} questions • {test.total_points} points
                            {test.time_limit && ` • ${test.time_limit} min`}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Link to={createPageUrl(`TakeTest?testId=${test.id}`)}>
                            <Button className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white">
                              {attempt ? 'Retake Test' : 'Start Test'}
                            </Button>
                          </Link>
                          {attempt && (
                            <Link to={createPageUrl(`TestResults?attemptId=${attempt.id}`)}>
                              <Button variant="outline" className="w-full mt-2">
                                View Best Results
                              </Button>
                            </Link>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {tests.length === 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <ClipboardCheck className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <p className="text-slate-600 text-lg mb-4">No tests available for {typeLabels[selectedType]}</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => setShowBulkDialog(true)} variant="outline">
                <Sparkles className="w-4 h-4 mr-2" />
                Bulk Generate All Levels
              </Button>
              <Button 
                onClick={() => setShowGenerateDialog(true)}
                className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate One Test
              </Button>
            </div>
          </motion.div>
        )}

        {showGenerateDialog && (
          <GenerateTestDialog
            type={selectedType}
            onClose={() => setShowGenerateDialog(false)}
          />
        )}

        {showBulkDialog && (
          <BulkGenerateTestsDialog
            type={selectedType}
            onClose={() => setShowBulkDialog(false)}
          />
        )}
      </div>
    </div>
  );
}