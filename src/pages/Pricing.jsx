
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Check, Zap, Crown, Brain, Target, Scale, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

const plans = [
  {
    id: "scenario_analysis",
    name: "Scenario Analysis",
    price: 12.99,
    icon: Brain,
    color: "from-purple-500 to-blue-600",
    features: [
      "Unlimited scenario exercises",
      "All difficulty levels",
      "AI feedback on answers",
      "Progress tracking",
      "Exercise editing"
    ]
  },
  {
    id: "logic_rules",
    name: "Logic Rules",
    price: 12.99,
    icon: Target,
    color: "from-blue-500 to-cyan-600",
    features: [
      "Unlimited logic exercises",
      "All difficulty levels",
      "AI feedback on answers",
      "Progress tracking",
      "Exercise editing"
    ]
  },
  {
    id: "legal_reasoning",
    name: "Legal Reasoning",
    price: 29.99,
    icon: Scale,
    color: "from-amber-600 to-orange-700",
    popular: false,
    features: [
      "Unlimited legal exercises",
      "Federal & State law",
      "AI legal analysis",
      "Counter-argument debates",
      "Case law references",
      "Progress tracking"
    ]
  },
  {
    id: "bundle",
    name: "Complete Bundle",
    price: 20.99,
    icon: Crown,
    color: "from-gradient-to-r from-purple-600 via-pink-600 to-orange-600",
    popular: true,
    savings: "Save $24.98/month",
    features: [
      "All Scenario Analysis features",
      "All Logic Rules features",
      "All Legal Reasoning features",
      "Full platform access",
      "Best value for serious learners"
    ]
  }
];

export default function Pricing() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email, status: 'active' }) : [],
    enabled: !!user,
    initialData: [],
  });

  const subscribeMutation = useMutation({
    mutationFn: async (planId) => {
      const plan = plans.find(p => p.id === planId);
      const nextBilling = new Date();
      nextBilling.setMonth(nextBilling.getMonth() + 1);

      return base44.entities.Subscription.create({
        user_email: user.email,
        subscription_type: planId,
        status: 'active',
        start_date: new Date().toISOString(),
        next_billing_date: nextBilling.toISOString(),
        monthly_price: plan.price
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      navigate(createPageUrl("Dashboard"));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (subscriptionId) => {
      return base44.entities.Subscription.update(subscriptionId, {
        status: 'cancelled'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    },
  });

  const hasSubscription = (planId) => {
    if (planId === 'bundle') {
      return subscriptions.some(sub => sub.subscription_type === 'bundle');
    }
    return subscriptions.some(sub => 
      sub.subscription_type === planId || sub.subscription_type === 'bundle'
    );
  };

  const handleSubscribe = async (planId) => {
    if (!user) {
      await base44.auth.redirectToLogin(window.location.href);
      return;
    }
    subscribeMutation.mutate(planId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
            Choose Your Learning Path
          </h1>
          <p className="text-xl text-slate-600 mb-2">
            Master critical thinking with AI-powered feedback
          </p>
          <p className="text-lg text-slate-500">
            Cancel anytime • No long-term commitment
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {plans.map((plan, index) => {
            const Icon = plan.icon;
            const isSubscribed = hasSubscription(plan.id);

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative"
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-0 right-0 flex justify-center z-10">
                    <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-1 shadow-lg">
                      <Sparkles className="w-3 h-3 mr-1" />
                      Best Value
                    </Badge>
                  </div>
                )}
                <Card className={`h-full ${plan.popular ? 'border-4 border-purple-400 shadow-2xl' : 'border-2 hover:border-purple-300'} transition-all duration-300 bg-white/80 backdrop-blur-sm ${plan.popular ? 'scale-105' : ''}`}>
                  <CardHeader>
                    <div className={`w-14 h-14 bg-gradient-to-br ${plan.color} rounded-xl flex items-center justify-center mb-4 shadow-lg`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <CardTitle className="text-2xl mb-2">{plan.name}</CardTitle>
                    <CardDescription>
                      <div className="flex items-baseline gap-1 mb-2">
                        <span className="text-4xl font-bold text-slate-900">${plan.price}</span>
                        <span className="text-slate-600">/month</span>
                      </div>
                      {plan.savings && (
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                          {plan.savings}
                        </Badge>
                      )}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3 mb-6">
                      {plan.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      onClick={() => handleSubscribe(plan.id)}
                      disabled={isSubscribed || subscribeMutation.isPending}
                      className={`w-full ${plan.popular ? `bg-gradient-to-r ${plan.color} hover:opacity-90` : 'bg-slate-900 hover:bg-slate-800'} text-white`}
                    >
                      {isSubscribed ? (
                        <>
                          <Check className="w-4 h-4 mr-2" />
                          Active
                        </>
                      ) : subscribeMutation.isPending ? (
                        "Processing..."
                      ) : (
                        <>
                          <Zap className="w-4 h-4 mr-2" />
                          Subscribe Now
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border-2 border-purple-200 mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-4 text-center">
            Frequently Asked Questions
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-slate-900 mb-2">Can I cancel anytime?</h3>
              <p className="text-slate-600">Yes! Cancel your subscription at any time with no penalties or fees.</p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-2">What's included in the bundle?</h3>
              <p className="text-slate-600">Full access to all three learning paths - Scenario Analysis, Logic Rules, and Legal Reasoning.</p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-2">Do I need separate subscriptions?</h3>
              <p className="text-slate-600">No! Choose individual paths or get the bundle for the best value.</p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 mb-2">Is there a free trial?</h3>
              <p className="text-slate-600">You can try exercises without a subscription, but AI feedback requires an active subscription.</p>
            </div>
          </div>
        </div>

        {user && subscriptions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border-2 border-slate-200"
          >
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Your Active Subscriptions</h2>
            <div className="space-y-4">
              {subscriptions.map((sub) => {
                const plan = plans.find(p => p.id === sub.subscription_type);
                if (!plan) return null;
                
                const Icon = plan.icon;
                
                return (
                  <div key={sub.id} className="flex items-center justify-between p-6 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 bg-gradient-to-br ${plan.color} rounded-lg flex items-center justify-center`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{plan.name}</h3>
                        <p className="text-sm text-slate-600">
                          ${sub.monthly_price}/month • Next billing: {new Date(sub.next_billing_date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => cancelMutation.mutate(sub.id)}
                      disabled={cancelMutation.isPending}
                      className="border-red-300 text-red-700 hover:bg-red-50"
                    >
                      {cancelMutation.isPending ? "Cancelling..." : "Cancel Subscription"}
                    </Button>
                  </div>
                );
              })}
            </div>
            <p className="text-sm text-slate-500 mt-4 text-center">
              Your access will continue until the next billing date after cancellation.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
