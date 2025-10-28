
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Brain, CheckCircle, Target, Scale, ArrowRight, Sparkles, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import DisclaimerModal from "@/components/DisclaimerModal";

export default function Landing() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication status
    base44.auth.isAuthenticated()
      .then((authenticated) => {
        setIsAuthenticated(authenticated);
        
        if (authenticated) {
          // User is logged in - check if we should redirect
          checkAndRedirect();
        } else {
          setIsLoading(false);
        }
      })
      .catch(() => {
        setIsAuthenticated(false);
        setIsLoading(false);
      });
  }, []);

  const checkAndRedirect = async () => {
    try {
      const user = await base44.auth.me();
      const subscriptions = await base44.entities.Subscription.filter({ 
        user_email: user.email, 
        status: 'active' 
      });

      const hasActiveSubscription = subscriptions.length > 0;

      if (hasActiveSubscription) {
        // Has subscription - go to dashboard
        navigate(createPageUrl("Dashboard"));
        return;
      }

      // No subscription - check disclaimer
      const disclaimerTimestamp = localStorage.getItem('disclaimer_accepted_timestamp');
      if (disclaimerTimestamp) {
        const acceptedDate = new Date(parseInt(disclaimerTimestamp));
        const now = new Date();
        const daysSince = (now - acceptedDate) / (1000 * 60 * 60 * 24);
        
        if (daysSince < 30) {
          sessionStorage.setItem('disclaimer_accepted', 'true');
          navigate(createPageUrl("Dashboard"));
        } else {
          localStorage.removeItem('disclaimer_accepted_timestamp');
          setShowDisclaimer(true);
          setIsLoading(false);
        }
      } else {
        setShowDisclaimer(true);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error checking redirect:", error);
      setIsLoading(false);
    }
  };

  const handleAcceptDisclaimer = () => {
    const timestamp = new Date().getTime();
    localStorage.setItem('disclaimer_accepted_timestamp', timestamp.toString());
    sessionStorage.setItem('disclaimer_accepted', 'true');
    setShowDisclaimer(false);
    navigate(createPageUrl("Dashboard"));
  };

  const handleGetStarted = () => {
    const disclaimerTimestamp = localStorage.getItem('disclaimer_accepted_timestamp');
    
    if (disclaimerTimestamp) {
      const acceptedDate = new Date(parseInt(disclaimerTimestamp));
      const now = new Date();
      const daysSince = (now - acceptedDate) / (1000 * 60 * 60 * 24);
      
      if (daysSince < 30) {
        base44.auth.redirectToLogin(createPageUrl("Dashboard"));
      } else {
        localStorage.removeItem('disclaimer_accepted_timestamp');
        setShowDisclaimer(true);
      }
    } else {
      setShowDisclaimer(true);
    }
  };

  const handleDisclaimerForLogin = () => {
    const timestamp = new Date().getTime();
    localStorage.setItem('disclaimer_accepted_timestamp', timestamp.toString());
    setShowDisclaimer(false);
    base44.auth.redirectToLogin(createPageUrl("Dashboard"));
  };

  // Always show content, even while loading
  return (
    <>
      <DisclaimerModal 
        open={showDisclaimer} 
        onAccept={isAuthenticated ? handleAcceptDisclaimer : handleDisclaimerForLogin} 
      />
      
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-blue-900">
        {/* Header */}
        <header className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <Brain className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">ThinkForge</h1>
                <p className="text-sm text-purple-200">Master Critical Thinking</p>
              </div>
            </div>
            
            {!isLoading && !isAuthenticated && (
              <Button
                onClick={handleGetStarted}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                Sign In
              </Button>
            )}
          </div>
        </header>

        {/* Hero Section */}
        <section className="container mx-auto px-4 py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="inline-block mb-6">
              <span className="bg-purple-500/20 text-purple-200 px-4 py-2 rounded-full text-sm font-medium border border-purple-400/30">
                AI-Powered Learning Platform
              </span>
            </div>
            
            <h2 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
              Master Critical Thinking
              <span className="block bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                With AI Feedback
              </span>
            </h2>
            
            <p className="text-xl md:text-2xl text-slate-300 mb-12 max-w-3xl mx-auto">
              Develop advanced reasoning skills through scenario analysis, logic rules, 
              and legal reasoning exercises powered by artificial intelligence.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button
                onClick={handleGetStarted}
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-lg px-8 py-6 shadow-2xl"
                disabled={isLoading}
              >
                {isLoading ? (
                  "Loading..."
                ) : (
                  <>
                    Get Started Free
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
              
              <Button
                onClick={() => {
                  document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                }}
                size="lg"
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 text-lg px-8 py-6"
              >
                Learn More
              </Button>
            </div>
          </motion.div>
        </section>

        {/* Features Grid */}
        <section id="features" className="container mx-auto px-4 py-16">
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              viewport={{ once: true }}
            >
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 h-full">
                <CardContent className="p-8">
                  <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center mb-6">
                    <Brain className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-4">Scenario Analysis</h3>
                  <p className="text-slate-300 mb-6">
                    Analyze complex situations, evaluate multiple perspectives, and develop 
                    comprehensive solutions with AI-guided feedback.
                  </p>
                  <ul className="space-y-2">
                    {['Real-world scenarios', 'Multiple difficulty levels', 'Instant AI feedback'].map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-slate-200">
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              viewport={{ once: true }}
            >
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 h-full">
                <CardContent className="p-8">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center mb-6">
                    <Target className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-4">Logic Rules</h3>
                  <p className="text-slate-300 mb-6">
                    Master logical reasoning, identify fallacies, and evaluate arguments 
                    with structured practice and detailed explanations.
                  </p>
                  <ul className="space-y-2">
                    {['Fallacy identification', 'Argument evaluation', 'Progressive difficulty'].map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-slate-200">
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              viewport={{ once: true }}
            >
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 h-full">
                <CardContent className="p-8">
                  <div className="w-14 h-14 bg-gradient-to-br from-amber-600 to-orange-700 rounded-xl flex items-center justify-center mb-6">
                    <Scale className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-4">Legal Reasoning</h3>
                  <p className="text-slate-300 mb-6">
                    Develop legal thinking skills with US Federal and State law exercises, 
                    complete with debate functionality and case references.
                  </p>
                  <ul className="space-y-2">
                    {['Federal & State law', 'IRAC methodology', 'Counter-argument debates'].map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-slate-200">
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="container mx-auto px-4 py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-3xl p-12 md:p-16 text-center"
          >
            <Sparkles className="w-16 h-16 text-white mx-auto mb-6" />
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Ready to Enhance Your Thinking?
            </h2>
            <p className="text-xl text-purple-100 mb-8 max-w-2xl mx-auto">
              Join ThinkForge today and start your journey to mastering critical thinking, 
              logical reasoning, and legal analysis.
            </p>
            <Button
              onClick={handleGetStarted}
              size="lg"
              className="bg-white text-purple-600 hover:bg-slate-100 text-lg px-8 py-6"
              disabled={isLoading}
            >
              {isLoading ? "Loading..." : "Start Learning Now"}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </motion.div>
        </section>

        {/* Footer */}
        <footer className="container mx-auto px-4 py-8 border-t border-white/10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Brain className="w-6 h-6 text-purple-400" />
              <span className="text-white font-semibold">ThinkForge</span>
            </div>
            <div className="flex flex-col md:flex-row items-center gap-4 text-slate-400 text-sm">
              <a href="mailto:contact@thinkforgeapp.com" className="hover:text-white transition-colors">
                contact@thinkforgeapp.com
              </a>
              <span className="hidden md:inline">•</span>
              <a href="mailto:support@thinkforgeapp.com" className="hover:text-white transition-colors">
                Support
              </a>
            </div>
            <p className="text-slate-400 text-sm">
              © 2025 ThinkForge. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}
