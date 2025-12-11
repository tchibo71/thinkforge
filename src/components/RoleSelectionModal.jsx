import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { User, GraduationCap, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

export default function RoleSelectionModal({ open, onRoleSelected }) {
  const [selectedRole, setSelectedRole] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roles = [
    {
      id: "standard",
      title: "Standard User",
      icon: User,
      color: "from-blue-500 to-cyan-600",
      description: "Direct access to all exercises and features. Best for self-directed learners who want to jump right in.",
      features: [
        "Immediate dashboard access",
        "All exercise modes available",
        "Progress tracking",
        "AI feedback on submissions"
      ]
    },
    {
      id: "academic",
      title: "Academic Model",
      icon: GraduationCap,
      color: "from-purple-500 to-indigo-600",
      description: "Structured learning with guided onboarding. Ideal for students, educators, and those seeking a methodical approach.",
      features: [
        "4-Step Thinking Process guide",
        "Structured onboarding module",
        "Deconstruct → Formulate → Synthesize → Reflect",
        "Enhanced learning scaffolding"
      ]
    }
  ];

  const handleConfirm = async () => {
    if (!selectedRole) return;
    
    setIsSubmitting(true);
    try {
      await base44.auth.updateMe({ user_role: selectedRole });
      onRoleSelected(selectedRole);
    } catch (error) {
      console.error("Error saving role:", error);
    }
    setIsSubmitting(false);
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-3xl" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader className="text-center">
          <DialogTitle className="text-2xl font-bold">Welcome to ThinkForge!</DialogTitle>
          <DialogDescription className="text-base">
            Choose your learning path. This selection will customize your experience.
          </DialogDescription>
        </DialogHeader>

        <div className="grid md:grid-cols-2 gap-4 my-6">
          {roles.map((role) => {
            const Icon = role.icon;
            const isSelected = selectedRole === role.id;
            
            return (
              <motion.div
                key={role.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card
                  className={`cursor-pointer transition-all h-full ${
                    isSelected 
                      ? 'border-2 border-purple-500 shadow-lg bg-purple-50' 
                      : 'border-2 border-transparent hover:border-slate-300'
                  }`}
                  onClick={() => setSelectedRole(role.id)}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`w-12 h-12 bg-gradient-to-br ${role.color} rounded-xl flex items-center justify-center shadow-md`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-lg">{role.title}</h3>
                          {isSelected && <CheckCircle2 className="w-5 h-5 text-purple-600" />}
                        </div>
                      </div>
                    </div>
                    
                    <p className="text-sm text-slate-600 mb-4">{role.description}</p>
                    
                    <ul className="space-y-2">
                      {role.features.map((feature, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm">
                          <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                          <span className="text-slate-700">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <Button
          onClick={handleConfirm}
          disabled={!selectedRole || isSubmitting}
          className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white py-6 text-lg mb-16"
        >
          {isSubmitting ? "Saving..." : "Continue with Selected Role"}
        </Button>

        <p className="text-xs text-center text-slate-500 mt-2">
          You can change this later in your profile settings.
        </p>
      </DialogContent>
    </Dialog>
  );
}