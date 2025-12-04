import React from "react";
import ReferralDashboard from "../components/ReferralDashboard";

export default function ReferralsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50 p-4 md:p-8 pb-16">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
            Referral Program
          </h1>
          <p className="text-slate-600 text-lg">
            Earn rewards by sharing ThinkForge with your friends
          </p>
        </div>
        
        <ReferralDashboard />
      </div>
    </div>
  );
}