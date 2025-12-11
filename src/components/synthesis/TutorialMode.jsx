import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GraduationCap, ChevronRight, ChevronLeft, CheckCircle2, HelpCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const TUTORIAL_STEPS = {
  beginner: [
    {
      title: "Welcome to Systems Synthesis",
      content: "You'll learn to break down complex problems into organized facts, identify relationships, and build actionable systems. Let's start with the basics!",
      action: "input_data",
      quiz: {
        question: "What is the first step in Systems Synthesis?",
        options: ["Gathering and inputting facts", "Building relationships", "Detecting patterns"],
        correct: 0,
        explanation: "We start by collecting all relevant facts and information about our system."
      }
    },
    {
      title: "Categorizing Facts",
      content: "Each fact belongs to a bucket: Cause (root issues), Effect (outcomes), Resource (assets), Constraint (limitations), etc. This helps us understand the role of each piece of information.",
      action: "categorize",
      quiz: {
        question: "Which bucket would 'Limited budget' belong to?",
        options: ["Resource", "Constraint", "Opportunity"],
        correct: 1,
        explanation: "Limited budget is a Constraint - it restricts what we can do in the system."
      }
    },
    {
      title: "Building Relationships",
      content: "Facts don't exist in isolation. We connect them with relationships like 'depends_on', 'enables', 'causes', etc. This creates a knowledge graph showing how everything connects.",
      action: "relationships",
      quiz: {
        question: "If A provides funding for B, what's the relationship?",
        options: ["A depends_on B", "A enables B", "A contradicts B"],
        correct: 1,
        explanation: "A enables B because the funding allows B to happen or function."
      }
    },
    {
      title: "Detecting Patterns",
      content: "Our AI finds strategic patterns like bottlenecks (choke points), leverage points (high-impact nodes), and feedback loops. These insights help you make better decisions.",
      action: "patterns",
      quiz: {
        question: "What is a bottleneck?",
        options: ["An unused resource", "A node that many others depend on", "A contradiction"],
        correct: 1,
        explanation: "A bottleneck is a critical node where many dependencies converge, creating a potential choke point."
      }
    },
    {
      title: "Creating System Proposals",
      content: "Finally, we generate complete system designs based on your graph. These are actionable plans you can implement in the real world!",
      action: "proposals"
    }
  ],
  intermediate: [
    {
      title: "Advanced Categorization",
      content: "Learn to handle multi-label classifications and edge cases. Some facts can belong to multiple buckets with different confidence levels.",
      action: "categorize",
      quiz: {
        question: "Can a fact be both a Resource AND a Constraint?",
        options: ["No", "Yes, with different confidence scores", "Only in Business domain"],
        correct: 1
      }
    },
    {
      title: "Relationship Types Deep Dive",
      content: "Master all 8 relationship types and when to use each. Understanding nuances like 'correlates_with' vs 'causes' is key.",
      action: "relationships",
      quiz: {
        question: "What's the difference between 'causes' and 'correlates_with'?",
        options: ["No difference", "Causes implies direct causation, correlates suggests association", "Correlates is stronger"],
        correct: 1
      }
    },
    {
      title: "Multi-Hop Inferences",
      content: "Follow chains of reasoning across multiple relationships to discover hidden insights (A→B→C implies A influences C).",
      action: "inferences"
    },
    {
      title: "Optimization Basics",
      content: "Learn to toggle variables and see how changes propagate through your system.",
      action: "optimize"
    }
  ],
  advanced: [
    {
      title: "Strategic Pattern Analysis",
      content: "Identify and leverage complex patterns for competitive advantage. Focus on cascade effects and second-order consequences.",
      action: "patterns"
    },
    {
      title: "Optimization Strategies",
      content: "Use simulated annealing and greedy heuristics to find optimal configurations for your objective function.",
      action: "optimize"
    },
    {
      title: "Visualization Mastery",
      content: "Use all 7 visualization types to understand your system from different angles. Cross-view selection helps identify key nodes.",
      action: "visualize"
    }
  ],
  expert: [
    {
      title: "Provenance & Confidence Metrics",
      content: "Every inference shows its reasoning chain and confidence scores. Use this for validation and debugging.",
      action: "provenance",
      showMetrics: true
    },
    {
      title: "Version Control & Collaboration",
      content: "Track every change, compare snapshots, and collaborate with suggested edits and comments.",
      action: "version"
    },
    {
      title: "Export & Integration",
      content: "Export to GraphML, DOT, JSON for integration with other tools. Build automated pipelines.",
      action: "export"
    }
  ]
};

export default function TutorialMode({ project, difficulty, onClose }) {
  const actualDifficulty = difficulty || project?.difficulty || "beginner";
  const [currentStep, setCurrentStep] = useState(0);
  const [showExplanation, setShowExplanation] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState(null);
  const [completedSteps, setCompletedSteps] = useState([]);

  const steps = TUTORIAL_STEPS[actualDifficulty] || TUTORIAL_STEPS.beginner;
  const step = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  const handleNext = () => {
    if (!completedSteps.includes(currentStep)) {
      setCompletedSteps([...completedSteps, currentStep]);
    }
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setQuizAnswer(null);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setQuizAnswer(null);
    }
  };

  const handleQuizAnswer = (answerIndex) => {
    setQuizAnswer(answerIndex);
  };

  const isQuizCorrect = step.quiz && quizAnswer === step.quiz.correct;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Tutorial Mode
            <Badge className="ml-2">{difficulty}</Badge>
          </CardTitle>
          <Badge variant="outline">
            Step {currentStep + 1} of {steps.length}
          </Badge>
        </div>
        <Progress value={progress} className="h-2 mt-2" />
      </CardHeader>
      <CardContent>
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">{step.title}</h3>
              <p className="text-slate-700 leading-relaxed">{step.content}</p>
            </div>

            {step.showMetrics && (
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <p className="text-sm text-purple-900">
                  <strong>Expert Tip:</strong> Look for confidence scores (0.0-1.0) on all relationships. 
                  Values above 0.7 are generally reliable. Check provenance chains to understand reasoning.
                </p>
              </div>
            )}

            {step.quiz && (
              <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5" />
                  Quick Quiz
                </h4>
                <p className="text-sm text-blue-800 mb-3">{step.quiz.question}</p>
                <div className="space-y-2">
                  {step.quiz.options.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuizAnswer(index)}
                      className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                        quizAnswer === index
                          ? index === step.quiz.correct
                            ? 'border-green-500 bg-green-50'
                            : 'border-red-500 bg-red-50'
                          : 'border-slate-200 hover:border-blue-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm">{option}</span>
                        {quizAnswer === index && (
                          <CheckCircle2 className={`w-5 h-5 ${index === step.quiz.correct ? 'text-green-600' : 'text-red-600'}`} />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
                {quizAnswer !== null && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`mt-3 p-3 rounded ${isQuizCorrect ? 'bg-green-100' : 'bg-orange-100'}`}
                  >
                    <p className="text-sm">
                      {isQuizCorrect ? '✓ Correct! ' : '✗ Not quite. '}
                      {step.quiz.explanation}
                    </p>
                  </motion.div>
                )}
              </div>
            )}

            {actualDifficulty === "beginner" && (
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-sm text-amber-900">
                  <strong>💡 Tip:</strong> Take your time with each step. Click "Explain Why" buttons throughout the app for more details.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex justify-between mt-6">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 0}
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>
          <Button
            onClick={handleNext}
            disabled={currentStep === steps.length - 1 || (step.quiz && quizAnswer === null)}
            className="bg-gradient-to-r from-purple-600 to-blue-600"
          >
            {currentStep === steps.length - 1 ? 'Complete' : 'Next'}
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}