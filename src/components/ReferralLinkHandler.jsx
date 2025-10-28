import { useEffect } from "react";
import { base44 } from "@/api/base44Client";

export default function ReferralLinkHandler() {
  useEffect(() => {
    const handleReferral = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const refCode = urlParams.get('ref');
      
      if (!refCode) return;
      
      // Store referral code in session for later (after signup)
      sessionStorage.setItem('pending_referral_code', refCode);
      
      try {
        // Track click
        const existingCode = await base44.entities.ReferralCode.filter({ code: refCode });
        
        if (existingCode.length > 0) {
          const referralCode = existingCode[0];
          
          // Check if user is authenticated
          const isAuth = await base44.auth.isAuthenticated();
          
          if (!isAuth) {
            // Just track the click for now
            await base44.entities.Referral.create({
              referrer_email: referralCode.user_email,
              referral_code: refCode,
              status: 'clicked',
              click_date: new Date().toISOString()
            });
            
            // Update click count
            await base44.entities.ReferralCode.update(referralCode.id, {
              total_signups: referralCode.total_signups + 1
            });
          } else {
            // User is already logged in, process immediately
            const user = await base44.auth.me();
            
            const existingReferral = await base44.entities.Referral.filter({
              referee_email: user.email
            });
            
            if (existingReferral.length === 0) {
              await base44.entities.Referral.create({
                referrer_email: referralCode.user_email,
                referee_email: user.email,
                referral_code: refCode,
                status: 'signed_up',
                click_date: new Date().toISOString(),
                signup_date: new Date().toISOString()
              });
            }
          }
        }
      } catch (error) {
        console.error('Error handling referral:', error);
      }
    };
    
    handleReferral();
  }, []);
  
  return null;
}