import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Sparkles, Brain, Search, Clock } from "lucide-react";
import { motion } from "framer-motion";

const assessmentCriteria = [
  {
    key: "clarity_of_logic",
    label: "Clarity of Logic",
    description: "How clear was your reasoning process?",
    icon: Brain
  },
  {
    key: "variable_identification",
    label: "Variable Identification",
    description: "How well did you identify key factors?",
    icon: Search
  },
  {
    key: "time_efficiency",
    label: "Time Efficiency",
    description: "How efficiently did you complete the exercise?",
    icon: Clock
  }
];

export default function SelfAssessmentWidget({ user, exerciseId, exerciseType, onComplete }) {
  const [ratings, setRatings] = useState({
    clarity_of_logic: 3,
    variable_identification: 3,
    time_efficiency: 3
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleRatingChange = (key, value) => {
    setRatings(prev => ({ ...prev, [key]: value[0] }));
  };

  const handleSubmit = async () => {
    if (!user) return;
    
    setIsSubmitting(true);
    
    await base44.entities.AssessmentLog.create({
      user_email: user.email,
      exercise_id: exerciseId,
      exercise_type: exerciseType,
      clarity_of_logic: ratings.clarity_of_logic,
      variable_identification: ratings.variable_identification,
      time_efficiency: ratings.time_efficiency
    });

    setIsSubmitting(false);
    setIsSubmitted(true);
    onComplete?.();
  };

  if (isSubmitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Card className="border-2 border-green-300 bg-green-50">
          <CardContent className="p-4 flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-600" />
            <p className="text-green-800 font-medium">Self-assessment saved! Great reflection.</p>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            Self-Assessment
          </CardTitle>
          <p className="text-sm text-slate-600">Rate your performance on this exercise</p>
        </CardHeader>
        <CardContent className="space-y-5">
          {assessmentCriteria.map((criterion) => {
            const Icon = criterion.icon;
            return (
              <div key={criterion.key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-slate-600" />
                    <Label className="font-medium">{criterion.label}</Label>
                  </div>
                  <span className="text-lg font-bold text-purple-600">{ratings[criterion.key]}</span>
                </div>
                <p className="text-xs text-slate-500">{criterion.description}</p>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">1</span>
                  <Slider
                    value={[ratings[criterion.key]]}
                    onValueChange={(value) => handleRatingChange(criterion.key, value)}
                    min={1}
                    max={5}
                    step={1}
                    className="flex-1"
                  />
                  <span className="text-xs text-slate-400">5</span>
                </div>
              </div>
            );
          })}

          <Button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white"
          >
            {isSubmitting ? "Saving..." : "Submit Self-Assessment"}
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}