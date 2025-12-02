import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Brain, Target, Scale, Trophy, Lock, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

const skillBadges = [
  {
    id: "risk_mitigation",
    name: "Risk Mitigation",
    description: "Master of analyzing complex scenarios",
    icon: Brain,
    color: "from-purple-500 to-blue-600",
    bgColor: "bg-purple-100",
    textColor: "text-purple-700",
    borderColor: "border-purple-300",
    exerciseType: "scenario_analysis",
    milestones: [
      { level: "beginner", required: 5, label: "Complete 5 Beginner exercises" },
      { level: "intermediate", required: 10, label: "Complete 10 Intermediate exercises" },
      { level: "advanced", required: 5, label: "Complete 5 Advanced exercises" },
    ]
  },
  {
    id: "deductive_mastery",
    name: "Deductive Mastery",
    description: "Expert in logical reasoning",
    icon: Target,
    color: "from-blue-500 to-cyan-600",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    borderColor: "border-blue-300",
    exerciseType: "logic_rules",
    milestones: [
      { level: "beginner", required: 5, label: "Complete 5 Beginner exercises" },
      { level: "intermediate", required: 10, label: "Complete 10 Intermediate exercises" },
      { level: "advanced", required: 5, label: "Complete 5 Advanced exercises" },
    ]
  },
  {
    id: "statutory_interpretation",
    name: "Statutory Interpretation",
    description: "Skilled in legal analysis",
    icon: Scale,
    color: "from-amber-600 to-orange-700",
    bgColor: "bg-amber-100",
    textColor: "text-amber-700",
    borderColor: "border-amber-300",
    exerciseType: "legal_reasoning",
    milestones: [
      { level: "beginner", required: 5, label: "Complete 5 Beginner exercises" },
      { level: "intermediate", required: 10, label: "Complete 10 Intermediate exercises" },
      { level: "advanced", required: 5, label: "Complete 5 Advanced exercises" },
    ]
  }
];

export default function SkillProficiencyTree({ progress, exercises }) {
  const getProgressByTypeAndLevel = (type, level) => {
    return progress.filter(p => {
      const ex = exercises.find(e => e.id === p.exercise_id);
      return ex?.type === type && ex?.level === level;
    }).length;
  };

  const calculateBadgeProgress = (badge) => {
    let totalRequired = 0;
    let totalCompleted = 0;

    badge.milestones.forEach(milestone => {
      const completed = getProgressByTypeAndLevel(badge.exerciseType, milestone.level);
      totalRequired += milestone.required;
      totalCompleted += Math.min(completed, milestone.required);
    });

    return {
      percentage: totalRequired > 0 ? Math.round((totalCompleted / totalRequired) * 100) : 0,
      isUnlocked: totalCompleted >= totalRequired,
      totalCompleted,
      totalRequired
    };
  };

  return (
    <Card className="shadow-xl border-none bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          Skill Proficiency Tree
        </CardTitle>
        <p className="text-sm text-slate-600">Complete milestones to unlock skill badges</p>
      </CardHeader>
      <CardContent className="space-y-6">
        {skillBadges.map((badge, index) => {
          const Icon = badge.icon;
          const { percentage, isUnlocked, totalCompleted, totalRequired } = calculateBadgeProgress(badge);

          return (
            <motion.div
              key={badge.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`relative p-4 rounded-xl border-2 ${badge.borderColor} ${badge.bgColor}`}
            >
              <div className="flex items-start gap-4">
                {/* Badge Icon */}
                <div className={`relative w-16 h-16 rounded-xl bg-gradient-to-br ${badge.color} flex items-center justify-center shadow-lg flex-shrink-0`}>
                  <Icon className="w-8 h-8 text-white" />
                  {isUnlocked ? (
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                      <CheckCircle2 className="w-4 h-4 text-white" />
                    </div>
                  ) : (
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-slate-400 rounded-full flex items-center justify-center border-2 border-white">
                      <Lock className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>

                {/* Badge Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={`font-bold ${badge.textColor}`}>{badge.name}</h3>
                    {isUnlocked && (
                      <Badge className="bg-green-500 text-white text-xs">Unlocked!</Badge>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mb-3">{badge.description}</p>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>Progress</span>
                      <span>{totalCompleted}/{totalRequired} milestones</span>
                    </div>
                    <div className="h-2 bg-white rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className={`h-full bg-gradient-to-r ${badge.color}`}
                      />
                    </div>
                  </div>

                  {/* Milestones */}
                  <div className="space-y-1">
                    {badge.milestones.map((milestone, mIndex) => {
                      const completed = getProgressByTypeAndLevel(badge.exerciseType, milestone.level);
                      const isMet = completed >= milestone.required;

                      return (
                        <div key={mIndex} className="flex items-center gap-2 text-xs">
                          {isMet ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                          ) : (
                            <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-300" />
                          )}
                          <span className={isMet ? "text-green-700 line-through" : "text-slate-600"}>
                            {milestone.label}
                          </span>
                          <span className={`ml-auto ${isMet ? "text-green-600" : "text-slate-500"}`}>
                            {Math.min(completed, milestone.required)}/{milestone.required}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
}