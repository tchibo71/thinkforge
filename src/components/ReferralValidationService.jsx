import { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

export default function ReferralValidationService({ user }) {
  useEffect(() => {
    if (!user) return;

    const validateReferrals = async () => {
      try {
        // Get all referrals that need validation
        const allReferrals = await base44.entities.Referral.list();
        const now = new Date();

        for (const referral of allReferrals) {
          // Skip already validated or expired referrals
          if (referral.status === 'validated' || referral.status === 'expired') continue;

          // Check for expired referrals (30 days from click, no subscription)
          if (referral.status === 'clicked' || referral.status === 'signed_up') {
            const clickDate = new Date(referral.click_date);
            const daysSinceClick = (now - clickDate) / (1000 * 60 * 60 * 24);
            
            if (daysSinceClick > 30) {
              await base44.entities.Referral.update(referral.id, {
                status: 'expired'
              });
              
              // Update referral code stats
              const referralCodes = await base44.entities.ReferralCode.filter({
                user_email: referral.referrer_email
              });
              
              if (referralCodes.length > 0) {
                const referralCode = referralCodes[0];
                await base44.entities.ReferralCode.update(referralCode.id, {
                  pending_referrals: Math.max(0, (referralCode.pending_referrals || 0) - 1)
                });
              }
              continue;
            }
          }

          // Check for referrals ready for validation (subscribed for 7+ days)
          if (referral.status === 'subscribed' && referral.subscription_date) {
            const subscriptionDate = new Date(referral.subscription_date);
            const daysSinceSubscription = (now - subscriptionDate) / (1000 * 60 * 60 * 24);
            
            if (daysSinceSubscription >= 7) {
              // Check if referee still has active subscription
              const activeSubscriptions = await base44.entities.Subscription.filter({
                user_email: referral.referee_email,
                status: 'active'
              });

              if (activeSubscriptions.length > 0) {
                // Validate the referral!
                await base44.entities.Referral.update(referral.id, {
                  status: 'validated',
                  validation_date: now.toISOString()
                });

                // Update referrer's referral code stats
                const referralCodes = await base44.entities.ReferralCode.filter({
                  user_email: referral.referrer_email
                });

                if (referralCodes.length > 0) {
                  const referralCode = referralCodes[0];
                  await base44.entities.ReferralCode.update(referralCode.id, {
                    successful_referrals: (referralCode.successful_referrals || 0) + 1,
                    pending_referrals: Math.max(0, (referralCode.pending_referrals || 0) - 1)
                  });
                }
              } else {
                // Subscription was cancelled before 7 days
                await base44.entities.Referral.update(referral.id, {
                  status: 'expired'
                });

                const referralCodes = await base44.entities.ReferralCode.filter({
                  user_email: referral.referrer_email
                });

                if (referralCodes.length > 0) {
                  const referralCode = referralCodes[0];
                  await base44.entities.ReferralCode.update(referralCode.id, {
                    pending_referrals: Math.max(0, (referralCode.pending_referrals || 0) - 1)
                  });
                }
              }
            }
          }
        }
      } catch (error) {
        console.error('Error validating referrals:', error);
      }
    };

    // Run validation on mount and every 5 minutes
    validateReferrals();
    const interval = setInterval(validateReferrals, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user]);

  return null;
}