import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Copy, Share2, Users, Gift, Clock, CheckCircle2, Mail, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ReferralDashboard() {
  const [user, setUser] = useState(null);
  const [copied, setCopied] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: referralCode } = useQuery({
    queryKey: ['referralCode', user?.email],
    queryFn: async () => {
      if (!user) return null;
      
      const existing = await base44.entities.ReferralCode.filter({ user_email: user.email });
      
      if (existing.length > 0) {
        return existing[0];
      }
      
      // Generate unique code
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
  });

  const { data: referrals = [] } = useQuery({
    queryKey: ['referrals', user?.email],
    queryFn: () => user ? base44.entities.Referral.filter({ referrer_email: user.email }, '-created_date') : [],
    enabled: !!user,
  });

  const referralUrl = referralCode ? `${window.location.origin}?ref=${referralCode.code}` : '';

  const getCurrentTier = (count) => {
    if (count >= 16) return { name: 'Free Month', discount: '100%', color: 'from-purple-500 to-pink-500' };
    if (count >= 6) return { name: '50% Off', discount: '50%', color: 'from-blue-500 to-cyan-500' };
    if (count >= 1) return { name: '25% Off', discount: '25%', color: 'from-green-500 to-emerald-500' };
    return { name: 'No Tier Yet', discount: '0%', color: 'from-slate-400 to-slate-500' };
  };

  const getNextTier = (count) => {
    if (count >= 16) return null;
    if (count >= 6) return { name: 'Free Month', needed: 16 - count };
    if (count >= 1) return { name: '50% Off', needed: 6 - count };
    return { name: '25% Off', needed: 1 - count };
  };

  const currentTier = getCurrentTier(referralCode?.successful_referrals || 0);
  const nextTier = getNextTier(referralCode?.successful_referrals || 0);

  const validatedReferrals = referrals.filter(r => r.status === 'validated').length;
  const pendingReferrals = referrals.filter(r => r.status === 'subscribed').length;
  const expiredReferrals = referrals.filter(r => r.status === 'expired').length;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareViaEmail = () => {
    const subject = encodeURIComponent('Try ThinkForge - Master Critical Thinking');
    const body = encodeURIComponent(`I've been using ThinkForge to improve my critical thinking skills and thought you might enjoy it too!\n\nSign up with my referral link:\n${referralUrl}\n\nIt offers AI-powered exercises in scenario analysis, logic rules, and legal reasoning.`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const shareViaTwitter = () => {
    const text = encodeURIComponent(`Master critical thinking with ThinkForge! ${referralUrl}`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
  };

  if (!referralCode) {
    return <div className="text-center py-8">Loading referral information...</div>;
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="bg-gradient-to-br from-purple-500 to-blue-600 text-white border-none shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Gift className="w-6 h-6" />
              Referral Program
            </CardTitle>
            <CardDescription className="text-purple-100">
              Share ThinkForge and earn discounts on your subscription
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-5 h-5" />
                  <span className="text-sm">Total Clicks</span>
                </div>
                <p className="text-3xl font-bold">{referralCode.total_signups}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-5 h-5" />
                  <span className="text-sm">Pending</span>
                </div>
                <p className="text-3xl font-bold">{pendingReferrals}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="text-sm">Validated</span>
                </div>
                <p className="text-3xl font-bold">{validatedReferrals}</p>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Gift className="w-5 h-5" />
                Your Current Tier
              </h3>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-2xl font-bold">{currentTier.name}</p>
                  <p className="text-purple-100">{currentTier.discount} discount on next billing</p>
                </div>
                <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${currentTier.color} flex items-center justify-center shadow-lg`}>
                  <span className="text-2xl font-bold">{currentTier.discount}</span>
                </div>
              </div>
              {nextTier && (
                <Alert className="bg-white/20 border-white/30 text-white">
                  <AlertDescription>
                    <strong>{nextTier.needed} more</strong> successful referral{nextTier.needed !== 1 ? 's' : ''} to reach <strong>{nextTier.name}</strong>!
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Share Your Referral Link
          </CardTitle>
          <CardDescription>
            Your friends get access to ThinkForge, and you earn discounts!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input 
              value={referralUrl} 
              readOnly 
              className="font-mono text-sm"
            />
            <Button onClick={copyToClipboard} variant="outline">
              <Copy className="w-4 h-4 mr-2" />
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={shareViaEmail} variant="outline" className="flex-1">
              <Mail className="w-4 h-4 mr-2" />
              Share via Email
            </Button>
            <Button onClick={shareViaTwitter} variant="outline" className="flex-1">
              <MessageCircle className="w-4 h-4 mr-2" />
              Share on Twitter
            </Button>
          </div>

          <div className="bg-slate-50 rounded-lg p-4 space-y-2 text-sm">
            <h4 className="font-semibold text-slate-900">How it works:</h4>
            <ul className="space-y-1 text-slate-600">
              <li>• Share your unique referral link with friends</li>
              <li>• They must subscribe within 30 days of clicking</li>
              <li>• After they stay subscribed for 7 days, you get credit</li>
              <li>• Discounts automatically apply to your next billing cycle</li>
            </ul>
          </div>

          <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-4 border border-green-200">
            <h4 className="font-semibold text-slate-900 mb-3">Reward Tiers:</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-700">1-5 successful referrals</span>
                <Badge className="bg-green-500">25% Off</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-700">6-15 successful referrals</span>
                <Badge className="bg-blue-500">50% Off</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-700">16+ successful referrals</span>
                <Badge className="bg-purple-500">Free Month!</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Referrals</CardTitle>
          <CardDescription>Track the status of your referrals</CardDescription>
        </CardHeader>
        <CardContent>
          {referrals.length === 0 ? (
            <p className="text-center text-slate-500 py-8">No referrals yet. Start sharing your link!</p>
          ) : (
            <div className="space-y-3">
              {referrals.map((referral) => (
                <div key={referral.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                  <div>
                    <p className="font-medium text-slate-900">
                      {referral.referee_email || 'Pending signup'}
                    </p>
                    <p className="text-sm text-slate-600">
                      Clicked: {new Date(referral.click_date).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="outline" className={
                    referral.status === 'validated' ? 'bg-green-50 text-green-700 border-green-300' :
                    referral.status === 'subscribed' ? 'bg-blue-50 text-blue-700 border-blue-300' :
                    referral.status === 'expired' ? 'bg-red-50 text-red-700 border-red-300' :
                    'bg-slate-50 text-slate-700 border-slate-300'
                  }>
                    {referral.status === 'validated' ? 'Completed ✓' :
                     referral.status === 'subscribed' ? 'Validating...' :
                     referral.status === 'expired' ? 'Expired' :
                     referral.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}