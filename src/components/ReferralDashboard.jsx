import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Copy, Share2, CheckCircle2, Clock, MousePointerClick, XCircle, Gift, AlertTriangle, Users } from "lucide-react";
import { motion } from "framer-motion";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ReferralDashboard() {
  const [user, setUser] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  // Optimized query with aggressive caching
  const { data: referralCode, isLoading: codeLoading } = useQuery({
    queryKey: ['referralCode', user?.email],
    queryFn: async () => {
      if (!user) return null;
      
      const existing = await base44.entities.ReferralCode.filter({ user_email: user.email });
      
      if (existing.length > 0) {
        return existing[0];
      }
      
      const code = `${user.full_name.split(' ')[0].toUpperCase()}${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      return await base44.entities.ReferralCode.create({
        user_email: user.email,
        code,
        total_signups: 0,
        successful_referrals: 0,
        pending_referrals: 0
      });
    },
    enabled: !!user,
    staleTime: 30000, // Cache for 30 seconds
    cacheTime: 300000, // Keep in cache for 5 minutes
  });

  const { data: referrals = [], isLoading: referralsLoading } = useQuery({
    queryKey: ['referrals', user?.email],
    queryFn: () => user ? base44.entities.Referral.filter({ referrer_email: user.email }, '-created_date', 50) : [],
    enabled: !!user,
    staleTime: 30000,
    cacheTime: 300000,
    initialData: [],
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: () => user ? base44.entities.Subscription.filter({ user_email: user.email, status: 'active' }) : [],
    enabled: !!user,
    staleTime: 30000,
    cacheTime: 300000,
    initialData: [],
  });

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600">Loading...</p>
      </div>
    );
  }

  const hasActiveSubscription = subscriptions.length > 0;
  const referralUrl = referralCode ? `${window.location.origin}?ref=${referralCode.code}` : '';
  
  const successfulReferrals = referralCode?.successful_referrals || 0;
  const pendingReferrals = referralCode?.pending_referrals || 0;
  const totalClicks = referralCode?.total_signups || 0;
  
  const validatedReferrals = referrals.filter(r => r.status === 'validated').length;
  const clickedReferrals = referrals.filter(r => r.status === 'clicked' || r.status === 'signed_up').length;
  const expiredReferrals = referrals.filter(r => r.status === 'expired').length;

  const getCurrentTier = () => {
    if (successfulReferrals >= 16) return { name: 'Tier Three', discount: '100% Free', color: 'from-purple-500 to-pink-600' };
    if (successfulReferrals >= 6) return { name: 'Tier Two', discount: '50% Off', color: 'from-blue-500 to-cyan-600' };
    if (successfulReferrals >= 1) return { name: 'Tier One', discount: '25% Off', color: 'from-green-500 to-emerald-600' };
    return { name: 'No Tier', discount: 'None', color: 'from-slate-400 to-slate-500' };
  };

  const getNextMilestone = () => {
    if (successfulReferrals < 1) return { count: 1, tier: 'Tier One (25% Off)' };
    if (successfulReferrals < 6) return { count: 6, tier: 'Tier Two (50% Off)' };
    if (successfulReferrals < 16) return { count: 16, tier: 'Tier Three (100% Free)' };
    return null;
  };

  const currentTier = getCurrentTier();
  const nextMilestone = getNextMilestone();

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareViaEmail = () => {
    const subject = encodeURIComponent('Join ThinkForge - Master Critical Thinking');
    const body = encodeURIComponent(`Hey! I've been using ThinkForge to improve my critical thinking skills and thought you might be interested too.\n\nUse my referral link to sign up: ${referralUrl}\n\nIt's a great platform with AI-powered feedback on scenario analysis, logic rules, and legal reasoning exercises.`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const shareViaTwitter = () => {
    const text = encodeURIComponent(`Leveling up my critical thinking skills with @ThinkForge! Join me: ${referralUrl}`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
  };

  if (!hasActiveSubscription) {
    return (
      <Alert className="bg-purple-50 border-purple-200">
        <Gift className="w-5 h-5 text-purple-600" />
        <AlertDescription className="text-purple-900">
          You need an active subscription to access the referral program. Subscribe to start earning rewards!
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Personalized Greeting */}
      <Card className="bg-gradient-to-r from-purple-500 to-blue-600 text-white border-none shadow-lg">
        <CardContent className="p-6">
          <h2 className="text-2xl font-bold mb-2">Hello, {user.full_name.split(' ')[0]}!</h2>
          <p className="text-purple-100">
            Share ThinkForge with friends and earn amazing discounts on your subscription!
          </p>
        </CardContent>
      </Card>

      {/* Important One-Time Discount Notice */}
      {successfulReferrals > 0 && (
        <Alert className="bg-amber-50 border-amber-300">
          <AlertTriangle className="w-5 h-5 text-amber-600" />
          <AlertDescription className="text-amber-900">
            <strong>IMPORTANT:</strong> One-Time Discount Only - Your {currentTier.discount} discount will be applied to your next billing cycle only. To continue receiving discounts, keep referring friends!
          </AlertDescription>
        </Alert>
      )}

      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-2 border-green-200 bg-green-50">
          <CardContent className="p-6 text-center">
            <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <p className="text-3xl font-bold text-green-700">{validatedReferrals}</p>
            <p className="text-sm text-green-600 font-medium">Validated</p>
          </CardContent>
        </Card>

        <Card className="border-2 border-blue-200 bg-blue-50">
          <CardContent className="p-6 text-center">
            <Clock className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="text-3xl font-bold text-blue-700">{pendingReferrals}</p>
            <p className="text-sm text-blue-600 font-medium">Pending</p>
          </CardContent>
        </Card>

        <Card className="border-2 border-yellow-200 bg-yellow-50">
          <CardContent className="p-6 text-center">
            <MousePointerClick className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
            <p className="text-3xl font-bold text-yellow-700">{clickedReferrals}</p>
            <p className="text-sm text-yellow-600 font-medium">Clicked</p>
          </CardContent>
        </Card>

        <Card className="border-2 border-red-200 bg-red-50">
          <CardContent className="p-6 text-center">
            <XCircle className="w-8 h-8 text-red-600 mx-auto mb-2" />
            <p className="text-3xl font-bold text-red-700">{expiredReferrals}</p>
            <p className="text-sm text-red-600 font-medium">Expired</p>
          </CardContent>
        </Card>
      </div>

      {/* Graduated Rewards System */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            <Gift className="w-6 h-6 text-purple-600" />
            Graduated Rewards System
          </CardTitle>
          <CardDescription>
            Earn bigger discounts as you refer more friends who subscribe
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Tier One */}
          <div className="flex items-start gap-4 p-4 bg-green-50 rounded-lg border-2 border-green-200">
            <div className="flex-shrink-0 w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center font-bold">
              1
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg text-green-900">Tier One</h3>
              <p className="text-2xl font-bold text-green-700">25% Off</p>
              <p className="text-sm text-green-700 mt-1">1-5 successful referrals</p>
            </div>
            {successfulReferrals >= 1 && successfulReferrals < 6 && (
              <Badge className="bg-green-600 text-white">Current Tier</Badge>
            )}
          </div>

          {/* Tier Two */}
          <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
            <div className="flex-shrink-0 w-10 h-10 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">
              2
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg text-blue-900">Tier Two</h3>
              <p className="text-2xl font-bold text-blue-700">50% Off</p>
              <p className="text-sm text-blue-700 mt-1">6-15 successful referrals</p>
            </div>
            {successfulReferrals >= 6 && successfulReferrals < 16 && (
              <Badge className="bg-blue-600 text-white">Current Tier</Badge>
            )}
          </div>

          {/* Tier Three */}
          <div className="flex items-start gap-4 p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
            <div className="flex-shrink-0 w-10 h-10 bg-purple-500 text-white rounded-full flex items-center justify-center font-bold">
              3
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg text-purple-900">Tier Three</h3>
              <p className="text-2xl font-bold text-purple-700">100% Free</p>
              <p className="text-sm text-purple-700 mt-1">16+ successful referrals</p>
            </div>
            {successfulReferrals >= 16 && (
              <Badge className="bg-purple-600 text-white">Current Tier</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Order Checklist */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">Order Checklist</CardTitle>
          <CardDescription>How the referral process works</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center font-bold text-sm">
              1
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">Share Your Link</h4>
              <p className="text-sm text-slate-600">Send your unique referral link to friends via email, social media, or messaging apps.</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center font-bold text-sm">
              2
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">They Sign Up</h4>
              <p className="text-sm text-slate-600">Your friend clicks the link and creates a ThinkForge account within 30 days.</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center font-bold text-sm">
              3
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">They Subscribe</h4>
              <p className="text-sm text-slate-600">Your friend purchases any subscription plan (Scenario Analysis, Logic Rules, Legal Reasoning, or Bundle).</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center font-bold text-sm">
              4
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">7-Day Validation</h4>
              <p className="text-sm text-slate-600">They remain subscribed for 7 full days. This prevents fraud and ensures genuine interest.</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center font-bold text-sm">
              5
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">You Get Rewarded!</h4>
              <p className="text-sm text-slate-600">Your discount is automatically applied to your next billing cycle based on your tier.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Next Successful Referral */}
      {nextMilestone && (
        <Card className="shadow-lg bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200">
          <CardHeader>
            <CardTitle className="text-xl">Next Successful Referral Worth</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <p className="text-4xl font-bold text-purple-700 mb-2">{currentTier.discount}</p>
              <p className="text-slate-600">
                {nextMilestone.count - successfulReferrals} more successful referral{nextMilestone.count - successfulReferrals !== 1 ? 's' : ''} to reach {nextMilestone.tier}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Important Information */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">Important Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-700">
          <div className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
            <p><strong>One-Time Discount:</strong> Your earned discount applies only to your next billing cycle. To continue receiving discounts, keep referring!</p>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
            <p><strong>Validation Period:</strong> Referrals must maintain their subscription for 7 days to count toward your rewards.</p>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
            <p><strong>Sign-Up Window:</strong> Your friends must subscribe within 30 days of clicking your referral link.</p>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
            <p><strong>Unlimited Referrals:</strong> There's no limit to how many friends you can refer. The more you share, the more you save!</p>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
            <p><strong>Discount Tiers:</strong> Your discount tier is based on lifetime successful referrals, but the discount only applies to your next month.</p>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
            <p><strong>Automatic Application:</strong> Discounts are automatically applied to your billing - no codes needed!</p>
          </div>
        </CardContent>
      </Card>

      {/* Share Your Referral Link */}
      <Card className="shadow-xl border-2 border-purple-300 bg-gradient-to-br from-white to-purple-50">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center gap-2">
            <Share2 className="w-6 h-6 text-purple-600" />
            Share Your Referral Link
          </CardTitle>
          <CardDescription>Get your unique link and start referring friends</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={referralUrl}
              readOnly
              className="font-mono text-sm bg-white"
            />
            <Button onClick={copyToClipboard} className="flex-shrink-0 bg-purple-600 hover:bg-purple-700">
              <Copy className="w-4 h-4 mr-2" />
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>

          <div className="flex gap-3">
            <Button onClick={shareViaEmail} variant="outline" className="flex-1">
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
              </svg>
              Email
            </Button>
            <Button onClick={shareViaTwitter} variant="outline" className="flex-1">
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              Twitter
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}