import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Brain, TrendingUp, Shield, Layers, MessageCircle, Trophy, ChevronRight, ChevronLeft, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const tourSteps = [
  {
    icon: TrendingUp,
    title: "Adaptive Difficulty",
    description: "ThinkForge automatically adjusts exercise difficulty based on your performance. Complete 3 exercises at 80%+ to level up!",
    color: "from-blue-500 to-cyan-600"
  },
  {
    icon: Shield,
    title: "Cognitive Bias Detection",
    description: "Our AI identifies logical fallacies and cognitive biases in your reasoning, helping you think more clearly and objectively.",
    color: "from-red-500 to-orange-600"
  },
  {
    icon: Layers,
    title: "Multi-Domain Analysis",
    description: "View your reasoning through multiple lenses: Logical, Ethical, Strategic, and Legal perspectives for comprehensive understanding.",
    color: "from-purple-500 to-pink-600"
  },
  {
    icon: MessageCircle,
    title: "Socratic Dialogue Coaching",
    description: "Engage with AI-guided questioning that helps you discover insights through thoughtful dialogue and reflection.",
    color: "from-green-500 to-emerald-600"
  },
  {
    icon: Trophy,
    title: "Gamification & Progress",
    description: "Earn achievements, build streaks, and track your skill development across all reasoning domains with detailed analytics.",
    color: "from-amber-500 to-yellow-600"
  }
];

export default function FeatureTour({ onComplete }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    const tourCompleted = localStorage.getItem('thinkforge_tour_completed');
    if (!tourCompleted) {
      setTimeout(() => setShowTour(true), 1000);
    }
  }, []);

  const handleNext = () => {
    if (currentStep < tourSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem('thinkforge_tour_completed', 'true');
    setShowTour(false);
    onComplete?.();
  };

  const handleSkip = () => {
    localStorage.setItem('thinkforge_tour_completed', 'true');
    setShowTour(false);
  };

  const step = tourSteps[currentStep];
  const Icon = step.icon;

  return (
    <Dialog open={showTour} onOpenChange={handleSkip}>
      <DialogContent className="max-w-2xl">
        <button
          onClick={handleSkip}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>

        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="bg-purple-50 text-purple-700">
              {currentStep + 1} of {tourSteps.length}
            </Badge>
          </div>
          <DialogTitle className="text-2xl">Welcome to ThinkForge! 🎉</DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="py-6"
          >
            <div className={`w-20 h-20 bg-gradient-to-br ${step.color} rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-xl`}>
              <Icon className="w-10 h-10 text-white" />
            </div>
            
            <h3 className="text-2xl font-bold text-slate-900 mb-4 text-center">
              {step.title}
            </h3>
            
            <p className="text-slate-600 text-lg text-center leading-relaxed">
              {step.description}
            </p>

            <div className="flex justify-center gap-2 mt-6">
              {tourSteps.map((_, index) => (
                <div
                  key={index}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    index === currentStep 
                      ? 'w-8 bg-purple-600' 
                      : 'w-2 bg-slate-300'
                  }`}
                />
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        <DialogFooter className="flex justify-between items-center">
          <Button
            variant="ghost"
            onClick={handleSkip}
            className="text-slate-600"
          >
            Skip Tour
          </Button>

          <div className="flex gap-2">
            {currentStep > 0 && (
              <Button
                variant="outline"
                onClick={handlePrev}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
            )}
            
            <Button
              onClick={handleNext}
              className="bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700"
            >
              {currentStep === tourSteps.length - 1 ? (
                "Get Started!"
              ) : (
                <>
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}