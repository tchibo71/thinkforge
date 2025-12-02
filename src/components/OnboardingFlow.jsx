import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, GraduationCap, Briefcase, Scale, ChevronRight, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const goals = [
  {
    id: "student",
    title: "Student",
    description: "Improve critical thinking for academics",
    icon: GraduationCap,
    color: "from-blue-500 to-cyan-600",
    recommended: ["scenario_analysis", "logic_rules"]
  },
  {
    id: "professional",
    title: "Professional",
    description: "Enhance decision-making & analysis",
    icon: Briefcase,
    color: "from-purple-500 to-pink-600",
    recommended: ["scenario_analysis", "logic_rules"]
  },
  {
    id: "law_student",
    title: "Law Student",
    description: "Master legal reasoning & argumentation",
    icon: Scale,
    color: "from-amber-600 to-orange-700",
    recommended: ["legal_reasoning", "scenario_analysis"]
  }
];

export default function OnboardingFlow({ user, onComplete }) {
  const [step, setStep] = useState(1);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  React.useEffect(() => {
    if (!user) return;
    const onboardingCompleted = localStorage.getItem(`onboarding_completed_${user.email}`);
    if (!onboardingCompleted) {
      setShowOnboarding(true);
    }
  }, [user]);

  const handleGoalSelect = (goalId) => {
    setSelectedGoal(goalId);
    // Auto-advance to step 2 after selection
    setTimeout(() => setStep(2), 300);
  };

  const handleComplete = async () => {
    if (user) {
      localStorage.setItem(`onboarding_completed_${user.email}`, 'true');
      
      // Store user goal preference
      await base44.auth.updateMe({ 
        onboarding_goal: selectedGoal 
      }).catch(() => {});
    }
    setShowOnboarding(false);
    onComplete?.();
  };

  if (!showOnboarding || !user) return null;

  return (
    <Dialog open={showOnboarding} onOpenChange={() => {}}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            <Brain className="w-6 h-6 text-purple-600" />
            Welcome to ThinkForge
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="py-4"
            >
              <p className="text-slate-600 mb-6 text-lg">
                Let's personalize your learning experience. What brings you to ThinkForge?
              </p>

              <div className="grid md:grid-cols-3 gap-4">
                {goals.map((goal) => {
                  const Icon = goal.icon;
                  const isSelected = selectedGoal === goal.id;

                  return (
                    <Card
                      key={goal.id}
                      className={`cursor-pointer transition-all duration-300 ${
                        isSelected
                          ? 'border-4 border-purple-500 shadow-xl scale-105'
                          : 'border-2 hover:border-purple-300 hover:shadow-lg'
                      }`}
                      onClick={() => handleGoalSelect(goal.id)}
                    >
                      <CardContent className="p-6">
                        <div className={`w-14 h-14 bg-gradient-to-br ${goal.color} rounded-xl flex items-center justify-center mb-4`}>
                          <Icon className="w-7 h-7 text-white" />
                        </div>
                        <h3 className="font-bold text-lg mb-2">{goal.title}</h3>
                        <p className="text-slate-600 text-sm">{goal.description}</p>
                        {isSelected && (
                          <Badge className="mt-3 bg-purple-100 text-purple-700">
                            Selected
                          </Badge>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              <div className="flex justify-end mt-6">
                <Button
                  onClick={() => setStep(2)}
                  disabled={!selectedGoal}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                >
                  Continue
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="py-4"
            >
              <div className="text-center mb-6">
                <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-3">
                  You're All Set!
                </h3>
                <p className="text-slate-600 text-lg">
                  Based on your goal, we recommend starting with:
                </p>
              </div>

              {selectedGoal && (
                <div className="bg-purple-50 p-6 rounded-lg border-2 border-purple-200 mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Badge className="bg-purple-600 text-white">Recommended For You</Badge>
                  </div>
                  <div className="space-y-2">
                    {goals.find(g => g.id === selectedGoal)?.recommended.map((rec, i) => (
                      <div key={i} className="flex items-center gap-2 text-slate-700">
                        <div className="w-2 h-2 bg-purple-600 rounded-full" />
                        <span className="capitalize">{rec.replace(/_/g, ' ')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-200 mb-6">
                <h4 className="font-semibold text-blue-900 mb-3">Quick Tips:</h4>
                <ul className="space-y-2 text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>Start with Guided Mode to get step-by-step coaching</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>Watch for cognitive bias alerts to improve reasoning</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>Build a 7-day streak to maximize learning</span>
                  </li>
                </ul>
              </div>

              <Button
                onClick={handleComplete}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700 py-6 text-lg"
              >
                Start Learning
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}