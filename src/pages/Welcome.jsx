import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Brain, Shield, BookOpen, Target, Scale, LogIn, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import DisclaimerModal from "@/components/DisclaimerModal";

export default function Welcome() {
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already logged in
    base44.auth.me()
      .then(() => {
        // User is logged in, redirect to dashboard
        navigate(createPageUrl("Dashboard"));
      })
      .catch(() => {
        // Not logged in, check if disclaimer was accepted
        const accepted = localStorage.getItem('disclaimer_accepted_timestamp');
        if (accepted) {
          const acceptedDate = new Date(parseInt(accepted));
          const now = new Date();
          const daysSince = (now - acceptedDate) / (1000 * 60 * 60 * 24);
          
          if (daysSince < 30) {
            setDisclaimerAccepted(true);
          } else {
            localStorage.removeItem('disclaimer_accepted_timestamp');
          }
        }
      });
  }, [navigate]);

  const handleAcceptDisclaimer = () => {
    const timestamp = new Date().getTime();
    localStorage.setItem('disclaimer_accepted_timestamp', timestamp.toString());
    setDisclaimerAccepted(true);
    setShowDisclaimer(false);
  };

  const handleLogin = () => {
    if (!disclaimerAccepted) {
      setShowDisclaimer(true);
    } else {
      base44.auth.redirectToLogin(createPageUrl("Dashboard"));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-blue-900 flex items-center justify-center p-4">
      <DisclaimerModal 
        open={showDisclaimer} 
        onAccept={handleAcceptDisclaimer} 
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl w-full"
      >
        <div className="text-center mb-12">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-purple-500 to-blue-600 rounded-3xl shadow-2xl mb-6"
          >
            <Brain className="w-14 h-14 text-white" />
          </motion.div>
          
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">
            Welcome to ThinkForge
          </h1>
          <p className="text-xl text-purple-200 mb-8">
            Master Critical Thinking Through AI-Powered Practice
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card className="bg-white/10 backdrop-blur-lg border-white/20 text-white">
            <CardContent className="pt-6">
              <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center mb-4">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Scenario Analysis</h3>
              <p className="text-purple-200 text-sm">
                Develop critical thinking through complex real-world scenarios
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-lg border-white/20 text-white">
            <CardContent className="pt-6">
              <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center mb-4">
                <Target className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Logic Rules</h3>
              <p className="text-purple-200 text-sm">
                Master logical reasoning and identify fallacies
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-lg border-white/20 text-white">
            <CardContent className="pt-6">
              <div className="w-12 h-12 bg-amber-600 rounded-lg flex items-center justify-center mb-4">
                <Scale className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Legal Reasoning</h3>
              <p className="text-purple-200 text-sm">
                Learn legal thinking with US Federal & State Law
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/95 backdrop-blur-lg shadow-2xl">
          <CardContent className="p-8">
            {!disclaimerAccepted ? (
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Shield className="w-8 h-8 text-red-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-3">
                  Before You Begin
                </h2>
                <p className="text-slate-600 mb-6 max-w-2xl mx-auto">
                  To access ThinkForge, you must read and accept our legal disclaimer. 
                  This disclaimer outlines important information about the educational nature 
                  of our platform and your responsibilities as a user.
                </p>
                <Button
                  onClick={() => setShowDisclaimer(true)}
                  size="lg"
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-lg px-8 py-6"
                >
                  <Shield className="w-5 h-5 mr-2" />
                  Read & Accept Disclaimer
                </Button>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-3">
                  You're All Set!
                </h2>
                <p className="text-slate-600 mb-6">
                  Disclaimer accepted. Sign in to start your critical thinking journey.
                </p>
                <Button
                  onClick={handleLogin}
                  size="lg"
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-lg px-8 py-6"
                >
                  <LogIn className="w-5 h-5 mr-2" />
                  Sign In to Continue
                </Button>
                <p className="text-sm text-slate-500 mt-4">
                  Your login session will be remembered for 30 days
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-purple-200 mt-8 text-sm">
          © 2024 ThinkForge. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
}