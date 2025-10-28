import { useEffect } from "react";
import { base44 } from "@/api/base44Client";

export default function ReferralLinkHandler() {
  useEffect(() => {
    const handleReferralLink = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const refCode = urlParams.get('ref');
      
      if (!refCode) return;

      try {
        // Check if user is authenticated
        const user = await base44.auth.me().catch(() => null);
        
        if (!user) {
          // Store referral code in session storage for after signup
          sessionStorage.setItem('pending_referral_code', refCode);
          return;
        }

        // User is logged in - process referral
        const referralCodes = await base44.entities.ReferralCode.filter({ code: refCode });
        
        if (referralCodes.length === 0) return;
        
        const referralCode = referralCodes[0];
        
        // Don't allow self-referral
        if (referralCode.user_email === user.email) return;
        
        // Check if this user already used this referral code
        const existingReferrals = await base44.entities.Referral.filter({
          referee_email: user.email,
          referral_code: refCode
        });
        
        if (existingReferrals.length > 0) return;
        
        // Create referral record
        await base44.entities.Referral.create({
          referrer_email: referralCode.user_email,
          referee_email: user.email,
          referral_code: refCode,
          status: 'signed_up',
          click_date: new Date().toISOString(),
          signup_date: new Date().toISOString()
        });
        
        // Update referral code stats
        await base44.entities.ReferralCode.update(referralCode.id, {
          total_signups: (referralCode.total_signups || 0) + 1
        });
        
        // Clean up URL
        window.history.replaceState({}, document.title, window.location.pathname);
        
      } catch (error) {
        console.error('Error processing referral:', error);
      }
    };

    handleReferralLink();
  }, []);

  return null;
}