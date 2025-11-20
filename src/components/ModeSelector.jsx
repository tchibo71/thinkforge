import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, Lightbulb, Trophy, Info } from "lucide-react";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const modes = [
  {
    id: "guided",
    name: "Guided Mode",
    icon: BookOpen,
    color: "from-blue-500 to-cyan-600",
    description: "Step-by-step coaching with hints and structured guidance",
    bestFor: "Beginners and those learning new reasoning techniques",
    features: ["Step-by-step hints", "Structured prompts", "Real-time tips", "Example answers"]
  },
  {
    id: "unguided",
    name: "Unguided Mode",
    icon: Lightbulb,
    color: "from-purple-500 to-pink-600",
    description: "Analyze freely and receive comprehensive feedback afterward",
    bestFor: "Intermediate learners building independence",
    features: ["Complete freedom", "Detailed post-feedback", "Pattern recognition", "Skill development"]
  },
  {
    id: "expert",
    name: "Expert Mode",
    icon: Trophy,
    color: "from-orange-500 to-red-600",
    description: "Challenge yourself against AI analysis or compete with others",
    bestFor: "Advanced users ready for competitive analysis",
    features: ["AI opponent debates", "Leaderboard ranking", "Complex scenarios", "Peer comparison"]
  }
];

export default function ModeSelector({ currentMode, onModeSelect, showDialog, onClose }) {
  if (!showDialog) return null;

  return (
    <Dialog open={showDialog} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Choose Your Learning Mode</DialogTitle>
          <DialogDescription>
            Select the mode that best matches your current skill level and learning goals
          </DialogDescription>
        </DialogHeader>

        <div className="grid md:grid-cols-3 gap-4">
          {modes.map((mode, index) => {
            const Icon = mode.icon;
            const isSelected = currentMode === mode.id;

            return (
              <motion.div
                key={mode.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card 
                  className={`cursor-pointer transition-all duration-300 ${
                    isSelected 
                      ? 'border-4 border-purple-500 shadow-xl scale-105' 
                      : 'border-2 hover:border-purple-300 hover:shadow-lg'
                  }`}
                  onClick={() => onModeSelect(mode.id)}
                >
                  <CardHeader>
                    <div className={`w-12 h-12 bg-gradient-to-br ${mode.color} rounded-lg flex items-center justify-center mb-3`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="text-lg">{mode.name}</CardTitle>
                    <CardDescription className="text-sm">{mode.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-start gap-2 text-sm">
                      <Info className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
                      <p className="text-slate-600"><strong>Best for:</strong> {mode.bestFor}</p>
                    </div>
                    <div className="space-y-1">
                      {mode.features.map((feature, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                          <div className="w-1.5 h-1.5 bg-purple-500 rounded-full" />
                          {feature}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onClose} className="bg-gradient-to-r from-purple-500 to-blue-600 text-white">
            Confirm Selection
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}