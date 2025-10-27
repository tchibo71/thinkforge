import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useQuery } from "@tanstack/react-query";
import { Brain, CheckCircle, Target, Scale, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import DisclaimerModal from "@/components/DisclaimerModal";

export default function Landing() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const navigate = useNavigate();

  const { data: subscriptions = [], isLoading: subsLoading } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email, status: 'active' }) : [],
    enabled: !!user,
    initialData: [],
  });

  useEffect(() => {
    // Check if user is authenticated
    base44.auth.me()
      .then((authenticatedUser) => {
        setUser(authenticatedUser);
        setCheckingAuth(false);
      })
      .catch(() => {
        setUser(null);
        setCheckingAuth(false);
      });
  }, []);

  useEffect(() => {
    // Handle authenticated user redirection
    if (!checkingAuth && user && !subsLoading) {
      const hasActiveSubscription = subscriptions.length > 0;

      if (hasActiveSubscription) {
        // Has subscription - go straight to dashboard
        navigate(createPageUrl("Dashboard"));
      } else {
        // No subscription - check disclaimer acceptance
        const disclaimerTimestamp = localStorage.getItem('disclaimer_accepted_timestamp');
        if (disclaimerTimestamp) {
          const acceptedDate = new Date(parseInt(disclaimerTimestamp));
          const now = new Date();
          const daysSince = (now - acceptedDate) / (1000 * 60 * 60 * 24);
          
          if (daysSince < 30) {
            // Disclaimer still valid - go to dashboard
            sessionStorage.setItem('disclaimer_accepted', 'true');
            navigate(createPageUrl("Dashboard"));
          } else {
            // Disclaimer expired - show it again
            localStorage.removeItem('disclaimer_accepted_timestamp');
            setShowDisclaimer(true);
          }
        } else {
          // Never accepted disclaimer - show it
          setShowDisclaimer(true);
        }
      }
    }
  }, [user, checkingAuth, subscriptions, subsLoading, navigate]);

  const handleAcceptDisclaimer = () => {
    const timestamp = new Date().getTime();
    localStorage.setItem('disclaimer_accepted_timestamp', timestamp.toString());
    sessionStorage.setItem('disclaimer_accepted', 'true');
    setShowDisclaimer(false);
    
    // After accepting disclaimer, redirect to dashboard
    navigate(createPageUrl("Dashboard"));
  };

  const handleGetStarted = () => {
    // Check if disclaimer has been accepted in last 30 days
    const disclaimerTimestamp = localStorage.getItem('disclaimer_accepted_timestamp');
    
    if (disclaimerTimestamp) {
      const acceptedDate = new Date(parseInt(disclaimerTimestamp));
      const now = new Date();
      const daysSince = (now - acceptedDate) / (1000 * 60 * 60 * 24);
      
      if (daysSince < 30) {
        // Disclaimer still valid - proceed to login
        base44.auth.redirectToLogin(createPageUrl("Dashboard"));
      } else {
        // Disclaimer expired - show it
        localStorage.removeItem('disclaimer_accepted_timestamp');
        setShowDisclaimer(true);
      }
    } else {
      // Never accepted - show disclaimer
      setShowDisclaimer(true);
    }
  };

  const handleDisclaimerForLogin = () => {
    const timestamp = new Date().getTime();
    localStorage.setItem('disclaimer_accepted_timestamp', timestamp.toString());
    setShowDisclaimer(false);
    
    // After accepting, redirect to login
    base44.auth.redirectToLogin(createPageUrl("Dashboard"));
  };

  // Show loading while checking authentication
  if (checkingAuth || (user && subsLoading)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-blue-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-blue-900 flex items-center justify-center p-4">
      <DisclaimerModal 
        open={showDisclaimer} 
        onAccept={user ? handleAcceptDisclaimer : handleDisclaimerForLogin} 
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-5xl w-full"
      >
        {/* Hero Section */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="inline-flex items-center justify-center w-28 h-28 bg-gradient-to-br from-purple-500 to-blue-600 rounded-3xl shadow-2xl mb-8"
          >
            <Brain className="w-16 h-16 text-white" />
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-5xl md:text-7xl font-bold text-white mb-6"
          >
            Welcome to <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">ThinkForge</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-xl md:text-2xl text-purple-200 mb-4"
          >
            Master Critical Thinking Through AI-Powered Practice
          </motion.p>
          
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-lg text-purple-300 max-w-2xl mx-auto"
          >
            Develop your analytical skills with scenario analysis, logic rules, and legal reasoning exercises
          </motion.p>
        </div>

        {/* Features Grid */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="grid md:grid-cols-3 gap-6 mb-12"
        >
          <Card className="bg-white/10 backdrop-blur-lg border-white/20 text-white hover:bg-white/15 transition-all duration-300">
            <CardContent className="pt-8 pb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-center">Scenario Analysis</h3>
              <p className="text-purple-200 text-center leading-relaxed">
                Analyze complex real-world situations and develop critical thinking through guided practice
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-lg border-white/20 text-white hover:bg-white/15 transition-all duration-300">
            <CardContent className="pt-8 pb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg">
                <Target className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-center">Logic Rules</h3>
              <p className="text-purple-200 text-center leading-relaxed">
                Master logical reasoning, identify fallacies, and evaluate arguments with precision
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-lg border-white/20 text-white hover:bg-white/15 transition-all duration-300">
            <CardContent className="pt-8 pb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-600 to-orange-700 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg">
                <Scale className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-center">Legal Reasoning</h3>
              <p className="text-purple-200 text-center leading-relaxed">
                Learn legal thinking with US Federal & State Law through real case scenarios
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Benefits Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-white/10 backdrop-blur-lg border-white/20 rounded-2xl p-8 mb-12"
        >
          <h2 className="text-3xl font-bold text-white text-center mb-8">Why ThinkForge?</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h4 className="text-white font-semibold mb-2">AI-Powered Feedback</h4>
                <p className="text-purple-200">Get instant, detailed feedback on your critical thinking and reasoning</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h4 className="text-white font-semibold mb-2">Progressive Difficulty</h4>
                <p className="text-purple-200">Start as a beginner and advance to expert-level exercises</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h4 className="text-white font-semibold mb-2">Track Your Progress</h4>
                <p className="text-purple-200">Monitor your improvement with detailed analytics and scoring</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h4 className="text-white font-semibold mb-2">Real-World Applications</h4>
                <p className="text-purple-200">Practice with scenarios relevant to professional and academic success</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* CTA Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="text-center"
        >
          <Card className="bg-gradient-to-r from-purple-600 to-blue-600 border-none shadow-2xl">
            <CardContent className="pt-12 pb-12">
              <Sparkles className="w-16 h-16 text-white mx-auto mb-6" />
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Ready to Master Critical Thinking?
              </h2>
              <p className="text-xl text-purple-100 mb-8">
                Start your journey today and unlock your analytical potential
              </p>
              <Button 
                onClick={handleGetStarted}
                size="lg"
                className="bg-white text-purple-600 hover:bg-purple-50 text-lg px-12 py-6 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
              >
                Get Started
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <p className="text-purple-200 text-sm mt-6">
                Free to try • Subscribe for unlimited access & AI feedback
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}