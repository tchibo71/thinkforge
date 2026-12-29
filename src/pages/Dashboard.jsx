import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Brain, Target, TrendingUp, Award, ChevronRight, Zap, Scale, Sparkles, Crown, Lock, Layers } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import ReferralValidationService from "../components/ReferralValidationService";
import FeatureTour from "../components/FeatureTour";
import OnboardingFlow from "../components/OnboardingFlow";
import SkillProficiencyTree from "../components/SkillProficiencyTree";
import RoleSelectionModal from "../components/RoleSelectionModal";
import AcademicOnboardingModule from "../components/AcademicOnboardingModule";
import DealDashboardCard from "../components/deal/DealDashboardCard";

const levelColors = {
  beginner: "from-green-400 to-emerald-500",
  intermediate: "from-blue-400 to-cyan-500",
  advanced: "from-purple-400 to-pink-500",
  expert: "from-orange-400 to-red-500"
};

const levelLabels = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert"
};

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [showFeatureTour, setShowFeatureTour] = useState(false);
  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [showAcademicOnboarding, setShowAcademicOnboarding] = useState(false);

  useEffect(() => {
    base44.auth.me().then((userData) => {
      setUser(userData);
      // Check if user needs to select a role (first login)
      if (userData && !userData.user_role) {
        setShowRoleSelection(true);
      } else if (userData?.user_role === 'academic' && !userData?.onboarding_completed) {
        // Academic users need to complete onboarding
        setShowAcademicOnboarding(true);
      }
    });
  }, []);

  const handleRoleSelected = (role) => {
    setShowRoleSelection(false);
    setUser(prev => ({ ...prev, user_role: role }));
    
    if (role === 'academic') {
      setShowAcademicOnboarding(true);
    }
  };

  const handleOnboardingComplete = () => {
    setShowAcademicOnboarding(false);
    setUser(prev => ({ ...prev, onboarding_completed: true }));
  };

  const { data: progress = [] } = useQuery({
    queryKey: ['userProgress', user?.email],
    queryFn: () => user ? base44.entities.UserProgress.filter({ user_email: user.email }) : [],
    enabled: !!user,
  });

  const { data: exercises = [] } = useQuery({
    queryKey: ['exercises'],
    queryFn: () => base44.entities.Exercise.list(),
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email, status: 'active' }) : [],
    enabled: !!user,
    initialData: [],
  });

  const hasAccess = (type) => {
    return subscriptions.some(sub => 
      sub.subscription_type === type || sub.subscription_type === 'bundle'
    );
  };

  const hasScenarioAccess = hasAccess('scenario_analysis');
  const hasLogicAccess = hasAccess('logic_rules');
  const hasLegalAccess = hasAccess('legal_reasoning');

  const scenarioExercises = exercises.filter(e => e.type === 'scenario_analysis');
  const logicExercises = exercises.filter(e => e.type === 'logic_rules');
  const legalExercises = exercises.filter(e => e.type === 'legal_reasoning');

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

  const avgScore = progress.length > 0 
    ? Math.round(progress.reduce((sum, p) => sum + (p.score || 0), 0) / progress.length)
    : 0;

  const { data: skills = [] } = useQuery({
    queryKey: ['userSkills', user?.email],
    queryFn: () => user ? base44.entities.UserSkills.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: []
  });

  const { data: achievements = [] } = useQuery({
    queryKey: ['achievements', user?.email],
    queryFn: () => user ? base44.entities.Achievement.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: []
  });

  const getRecommendedMode = (exerciseType) => {
    const userSkill = skills.find(s => s.exercise_type === exerciseType);
    if (!userSkill) return "Guided Mode";
    
    const level = userSkill.current_level;
    if (level === "beginner") return "Guided Mode";
    if (level === "intermediate") return "Unguided Mode";
    if (level === "advanced" || level === "expert") return "Expert Mode";
    return "Guided Mode";
  };

  const getNextAchievement = () => {
    const total = progress.length;
    if (total < 10) return { name: "10 Exercises", progress: total, total: 10 };
    if (total < 50) return { name: "50 Exercises", progress: total, total: 50 };
    if (total < 100) return { name: "100 Exercises", progress: total, total: 100 };
    return null;
  };

  const nextAchievement = getNextAchievement();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 p-4 md:p-8 pb-16">
      <ReferralValidationService user={user} />
      
      {/* Role Selection Modal - Non-skippable for new users */}
      <RoleSelectionModal 
        open={showRoleSelection} 
        onRoleSelected={handleRoleSelected} 
      />
      
      {/* Academic Onboarding - 4-Step Thinking Process */}
      <AcademicOnboardingModule 
        open={showAcademicOnboarding} 
        onComplete={handleOnboardingComplete} 
      />
      
      {/* Standard onboarding flow only for standard users */}
      {user?.user_role === 'standard' && (
        <OnboardingFlow user={user} onComplete={() => setShowFeatureTour(true)} />
      )}
      {showFeatureTour && <FeatureTour />}
      
      <div className="max-w-7xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-2">
            Welcome back{user ? `, ${user.full_name.split(' ')[0]}` : ''}!
          </h1>
          <p className="text-slate-600 text-lg">Ready to sharpen your critical thinking skills?</p>
        </motion.div>

        {subscriptions.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Card className="bg-gradient-to-r from-purple-500 to-blue-600 text-white border-none shadow-xl">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold mb-2">Unlock Full Access</h3>
                    <p className="text-purple-100 mb-4">
                      Subscribe to get AI feedback, unlimited exercises, and track your progress
                    </p>
                    <Link to={createPageUrl("Pricing")}>
                      <Button className="bg-white text-purple-600 hover:bg-purple-50">
                        <Sparkles className="w-4 h-4 mr-2" />
                        Unlock All for $64.99/mo
                      </Button>
                    </Link>
                  </div>
                  <Crown className="w-24 h-24 text-purple-200 hidden md:block" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="bg-gradient-to-br from-purple-500 to-blue-600 text-white border-none shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Zap className="w-5 h-5" />
                  Exercises Completed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold">{progress.length}</p>
                <p className="text-purple-100 text-sm mt-2">Keep up the great work!</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white border-none shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white text-sm">
                  <TrendingUp className="w-5 h-5" />
                  Skill Improvement (Last 30 Days)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const now = new Date();
                  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                  const fifteenDaysAgo = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
                  
                  const last30 = progress.filter(p => new Date(p.created_date) >= thirtyDaysAgo);
                  const first15 = last30.filter(p => new Date(p.created_date) < fifteenDaysAgo);
                  const last15 = last30.filter(p => new Date(p.created_date) >= fifteenDaysAgo);
                  
                  const avgFirst = first15.length > 0 
                    ? first15.reduce((sum, p) => sum + (p.score || 0), 0) / first15.length 
                    : 0;
                  const avgLast = last15.length > 0 
                    ? last15.reduce((sum, p) => sum + (p.score || 0), 0) / last15.length 
                    : 0;
                  
                  const improvement = Math.round(avgLast - avgFirst);
                  const hasData = first15.length > 0 && last15.length > 0;
                  
                  return (
                    <>
                      <p className="text-4xl font-bold">
                        {hasData ? (improvement >= 0 ? '+' : '') + improvement + '%' : '--'}
                      </p>
                      <p className="text-green-100 text-sm mt-2">
                        {hasData 
                          ? improvement >= 0 ? 'Great progress!' : 'Keep practicing!'
                          : 'Complete more exercises to track improvement'}
                      </p>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="bg-gradient-to-br from-orange-500 to-red-600 text-white border-none shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Award className="w-5 h-5" />
                  Skill Badges
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold">
                  {(() => {
                    let unlocked = 0;
                    const types = ['scenario_analysis', 'logic_rules', 'legal_reasoning'];
                    types.forEach(type => {
                      const typeProgress = progress.filter(p => {
                        const ex = exercises.find(e => e.id === p.exercise_id);
                        return ex?.type === type;
                      });
                      const intermediate = typeProgress.filter(p => {
                        const ex = exercises.find(e => e.id === p.exercise_id);
                        return ex?.level === 'intermediate';
                      }).length;
                      if (intermediate >= 10) unlocked++;
                    });
                    return unlocked;
                  })()}/3
                </p>
                <p className="text-orange-100 text-sm mt-2">Badges unlocked</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Skill Proficiency Tree */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.35 }}
          className="mb-8"
        >
          <SkillProficiencyTree progress={progress} exercises={exercises} />
        </motion.div>

        {/* Quick Link to Systems Synthesis */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.37 }}
          className="mb-8"
        >
          <Link to={createPageUrl("SystemsSynthesis")}>
            <Card className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white border-none shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                      <Layers className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold mb-1">Systems Synthesis</h3>
                      <p className="text-purple-100">
                        Build and analyze complex systems with AI-powered insights
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-8 h-8 text-white/80" />
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>

        <DealDashboardCard
          completed={progress.filter(p => exercises.find(e => e.id === p.exercise_id)?.type === 'deal_behind_deal').length}
        />

        <div className="grid lg:grid-cols-3 gap-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
            <Card className="shadow-xl border-none overflow-hidden bg-white/80 backdrop-blur-sm relative">
              {!hasScenarioAccess && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                  <div className="text-center p-6">
                    <Lock className="w-12 h-12 text-white mx-auto mb-3" />
                    <Link to={createPageUrl("Pricing")}>
                      <Button className="bg-white text-purple-600 hover:bg-purple-50">
                        Subscribe for $29.99/mo
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
              <div className="bg-gradient-to-r from-purple-500 to-blue-600 p-6 text-white">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <Brain className="w-8 h-8" />
                    <h2 className="text-2xl font-bold">Scenario Analysis</h2>
                  </div>
                  <Badge className="bg-white/20 text-white border-white/30">
                    {getRecommendedMode("scenario_analysis")}
                  </Badge>
                </div>
                <p className="text-purple-100">
                  Develop critical thinking through complex scenarios
                </p>
              </div>
              <CardContent className="p-6">
                <div className="space-y-3 mb-6">
                  {['beginner', 'intermediate', 'advanced', 'expert'].map((level) => {
                    const levelExercises = scenarioExercises.filter(e => e.level === level);
                    const completed = scenarioProgress.filter(p => {
                      const ex = exercises.find(e => e.id === p.exercise_id);
                      return ex?.level === level;
                    }).length;
                    const total = levelExercises.length;
                    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

                    return (
                      <div key={level} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${levelColors[level]}`} />
                          <span className="font-medium">{levelLabels[level]}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-600">{completed}/{total}</span>
                          <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div 
                              className={`h-full bg-gradient-to-r ${levelColors[level]} transition-all duration-500`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <Link to={createPageUrl("ScenarioAnalysis")}>
                  <Button className="w-full bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white">
                    Start Practicing
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <Card className="shadow-xl border-none overflow-hidden bg-white/80 backdrop-blur-sm relative">
              {!hasLogicAccess && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                  <div className="text-center p-6">
                    <Lock className="w-12 h-12 text-white mx-auto mb-3" />
                    <Link to={createPageUrl("Pricing")}>
                      <Button className="bg-white text-blue-600 hover:bg-blue-50">
                        Subscribe for $29.99/mo
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
              <div className="bg-gradient-to-r from-blue-500 to-cyan-600 p-6 text-white">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <Target className="w-8 h-8" />
                    <h2 className="text-2xl font-bold">Logic Rules</h2>
                  </div>
                  <Badge className="bg-white/20 text-white border-white/30">
                    {getRecommendedMode("logic_rules")}
                  </Badge>
                </div>
                <p className="text-blue-100">
                  Master logical reasoning and argumentation
                </p>
              </div>
              <CardContent className="p-6">
                <div className="space-y-3 mb-6">
                  {['beginner', 'intermediate', 'advanced', 'expert'].map((level) => {
                    const levelExercises = logicExercises.filter(e => e.level === level);
                    const completed = logicProgress.filter(p => {
                      const ex = exercises.find(e => e.id === p.exercise_id);
                      return ex?.level === level;
                    }).length;
                    const total = levelExercises.length;
                    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

                    return (
                      <div key={level} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${levelColors[level]}`} />
                          <span className="font-medium">{levelLabels[level]}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-600">{completed}/{total}</span>
                          <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div 
                              className={`h-full bg-gradient-to-r ${levelColors[level]} transition-all duration-500`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <Link to={createPageUrl("LogicRules")}>
                  <Button className="w-full bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white">
                    Start Practicing
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }}>
            <Card className="shadow-xl border-none overflow-hidden bg-white/80 backdrop-blur-sm relative">
              {!hasLegalAccess && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                  <div className="text-center p-6">
                    <Lock className="w-12 h-12 text-white mx-auto mb-3" />
                    <Link to={createPageUrl("Pricing")}>
                      <Button className="bg-white text-amber-700 hover:bg-amber-50">
                        Subscribe for $29.99/mo
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
              <div className="bg-gradient-to-r from-amber-600 to-orange-700 p-6 text-white">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <Scale className="w-8 h-8" />
                    <h2 className="text-2xl font-bold">Legal Reasoning</h2>
                  </div>
                  <Badge className="bg-white/20 text-white border-white/30">
                    {getRecommendedMode("legal_reasoning")}
                  </Badge>
                </div>
                <p className="text-amber-100">
                  Master legal thinking & US Federal Code
                </p>
              </div>
              <CardContent className="p-6">
                <div className="space-y-3 mb-6">
                  {['beginner', 'intermediate', 'advanced', 'expert'].map((level) => {
                    const levelExercises = legalExercises.filter(e => e.level === level);
                    const completed = legalProgress.filter(p => {
                      const ex = exercises.find(e => e.id === p.exercise_id);
                      return ex?.level === level;
                    }).length;
                    const total = levelExercises.length;
                    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

                    return (
                      <div key={level} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${levelColors[level]}`} />
                          <span className="font-medium">{levelLabels[level]}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-600">{completed}/{total}</span>
                          <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div 
                              className={`h-full bg-gradient-to-r ${levelColors[level]} transition-all duration-500`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <Link to={createPageUrl("LegalReasoning")}>
                  <Button className="w-full bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white">
                    Start Practicing
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}