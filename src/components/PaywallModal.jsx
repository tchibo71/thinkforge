import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Crown, Sparkles, Check, Grid3X3, Zap, Brain } from "lucide-react";
import { motion } from "framer-motion";

const premiumFeatures = [
  { icon: Zap, text: "Unlimited exercises per day" },
  { icon: Grid3X3, text: "2x2 Impact-Uncertainty Matrix Tool" },
  { icon: Brain, text: "Advanced AI feedback & analysis" },
  { icon: Sparkles, text: "Priority support" },
];

export default function PaywallModal({ open, onClose, exercisesUsed = 5, dailyLimit = 5, exerciseTitle, exerciseContent }) {
  const getPreviewText = (content) => {
    if (!content) return null;
    const lines = content.split('\n').filter(line => line.trim());
    return lines.slice(0, 2).join(' ').substring(0, 150) + (content.length > 150 ? '...' : '');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="w-20 h-20 bg-gradient-to-br from-amber-400 to-orange-600 rounded-full flex items-center justify-center shadow-xl"
            >
              <Crown className="w-10 h-10 text-white" />
            </motion.div>
          </div>
          <DialogTitle className="text-2xl text-center">
            Daily Limit Reached
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {exerciseTitle && (
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
              <h4 className="font-semibold text-slate-900 mb-2">{exerciseTitle}</h4>
              {exerciseContent && (
                <p className="text-sm text-slate-600 italic">
                  "{getPreviewText(exerciseContent)}"
                </p>
              )}
              <div className="mt-3 h-8 bg-gradient-to-b from-transparent to-slate-100 flex items-end justify-center">
                <span className="text-xs text-slate-400">Content locked</span>
              </div>
            </div>
          )}

          <div className="text-center">
            <p className="text-slate-600 mb-2">
              You've completed <span className="font-bold text-purple-600">{exercisesUsed}/{dailyLimit}</span> exercises today.
            </p>
            <p className="text-slate-500 text-sm">
              Upgrade to Premium for unlimited access!
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-4 rounded-xl border-2 border-purple-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-purple-900">Premium Plan</h3>
              <Badge className="bg-purple-600 text-white">Best Value</Badge>
            </div>
            <ul className="space-y-3">
              {premiumFeatures.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center gap-3"
                  >
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                      <Check className="w-4 h-4 text-green-600" />
                    </div>
                    <span className="text-slate-700">{feature.text}</span>
                  </motion.li>
                );
              })}
            </ul>
          </div>

          <div className="space-y-3">
            <Link to={createPageUrl("Pricing")} className="block">
              <Button className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-6 text-lg">
                <Sparkles className="w-5 h-5 mr-2" />
                Upgrade to Premium
              </Button>
            </Link>
            <Button variant="ghost" onClick={onClose} className="w-full text-slate-500">
              Maybe later
            </Button>
          </div>

          <p className="text-center text-xs text-slate-400">
            Your daily limit resets at midnight
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}