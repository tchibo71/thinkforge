import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Search, 
  PenTool, 
  Layers, 
  Lightbulb, 
  ArrowRight, 
  ArrowLeft,
  CheckCircle2,
  GraduationCap
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const ONBOARDING_STEPS = [
  {
    id: "deconstruct",
    title: "Step 1: Deconstruct",
    icon: Search,
    color: "from-blue-500 to-cyan-600",
    content: "Break down complex problems into their fundamental components.",
    description: "Before solving any problem, you must first understand its parts. Deconstruction involves:",
    points: [
      "Identifying all variables and stakeholders involved",
      "Separating facts from assumptions",
      "Recognizing the boundaries and constraints of the problem",
      "Mapping relationships between different elements"
    ],
    tip: "Ask yourself: What are the key pieces of information here? What do I know for certain vs. what am I assuming?"
  },
  {
    id: "formulate",
    title: "Step 2: Formulate",
    icon: PenTool,
    color: "from-purple-500 to-indigo-600",
    content: "Develop structured hypotheses and potential approaches.",
    description: "Once you understand the components, formulate your approach:",
    points: [
      "Generate multiple possible solutions or interpretations",
      "Apply relevant frameworks, rules, or principles",
      "Consider both obvious and non-obvious approaches",
      "Prioritize based on likelihood and impact"
    ],
    tip: "Don't settle on your first idea. Generate at least 2-3 alternative approaches before committing."
  },
  {
    id: "synthesize",
    title: "Step 3: Synthesize",
    icon: Layers,
    color: "from-amber-500 to-orange-600",
    content: "Combine insights into a coherent, well-reasoned argument.",
    description: "Bring your analysis together into a unified response:",
    points: [
      "Connect your deconstructed elements to your formulated approach",
      "Build logical bridges between premises and conclusions",
      "Address potential counterarguments proactively",
      "Structure your response for clarity and persuasion"
    ],
    tip: "Your synthesis should tell a story—each point should naturally lead to the next."
  },
  {
    id: "reflect",
    title: "Step 4: Reflect",
    icon: Lightbulb,
    color: "from-green-500 to-emerald-600",
    content: "Evaluate your reasoning and identify areas for improvement.",
    description: "Critical reflection strengthens future performance:",
    points: [
      "Review your reasoning process, not just the outcome",
      "Identify any biases that may have influenced your thinking",
      "Consider what you would do differently next time",
      "Extract transferable lessons for similar problems"
    ],
    tip: "The best learners spend as much time reflecting on their process as they do on the problem itself."
  }
];

export default function AcademicOnboardingModule({ open, onComplete }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const progress = ((currentStep + 1) / ONBOARDING_STEPS.length) * 100;
  const step = ONBOARDING_STEPS[currentStep];
  const Icon = step.icon;
  const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      handleComplete();
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    setIsSubmitting(true);
    try {
      await base44.auth.updateMe({ onboarding_completed: true });
      onComplete();
    } catch (error) {
      console.error("Error completing onboarding:", error);
    }
    setIsSubmitting(false);
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="max-w-2xl max-h-[90vh] overflow-y-auto" 
        onPointerDownOutside={(e) => e.preventDefault()} 
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="flex items-center justify-between mb-2">
            <Badge className="bg-purple-100 text-purple-700">
              <GraduationCap className="w-3 h-3 mr-1" />
              Academic Onboarding
            </Badge>
            <span className="text-sm text-slate-500">
              {currentStep + 1} of {ONBOARDING_STEPS.length}
            </span>
          </div>
          <Progress value={progress} className="h-2 mb-4" />
          <DialogTitle className="text-2xl">The 4-Step Thinking Process</DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Step Header */}
            <div className="flex items-center gap-4">
              <div className={`w-16 h-16 bg-gradient-to-br ${step.color} rounded-2xl flex items-center justify-center shadow-lg`}>
                <Icon className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">{step.title}</h3>
                <p className="text-slate-600">{step.content}</p>
              </div>
            </div>

            {/* Step Content */}
            <div className="bg-slate-50 p-5 rounded-xl">
              <p className="text-slate-700 mb-4">{step.description}</p>
              <ul className="space-y-3">
                {step.points.map((point, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-700">{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Pro Tip */}
            <div className={`bg-gradient-to-r ${step.color} p-4 rounded-xl text-white`}>
              <p className="font-semibold mb-1">💡 Pro Tip:</p>
              <p className="text-sm opacity-90">{step.tip}</p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 0}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <Button
            onClick={handleNext}
            disabled={isSubmitting}
            className={`bg-gradient-to-r ${step.color} text-white`}
          >
            {isSubmitting ? "Completing..." : isLastStep ? "Complete Onboarding" : "Next Step"}
            {!isLastStep && <ArrowRight className="w-4 h-4 ml-2" />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}