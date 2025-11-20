import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, X } from "lucide-react";

const features = [
  { name: "Basic Exercises", free: true, individual: true, bundle: true },
  { name: "AI Feedback", free: false, individual: true, bundle: true },
  { name: "Progress Tracking", free: false, individual: true, bundle: true },
  { name: "Adaptive Difficulty", free: false, individual: true, bundle: true },
  { name: "Cognitive Bias Detection", free: false, individual: true, bundle: true },
  { name: "Multi-Domain Analysis", free: false, individual: true, bundle: true },
  { name: "Socratic Dialogue Coaching", free: false, individual: true, bundle: true },
  { name: "Debate Mode (Legal)", free: false, individual: "Legal only", bundle: true },
  { name: "Full Analytics Dashboard", free: false, individual: true, bundle: true },
  { name: "Achievement System", free: true, individual: true, bundle: true },
  { name: "Referral Rewards", free: true, individual: true, bundle: true },
  { name: "All Exercise Types", free: false, individual: false, bundle: true },
  { name: "Monthly Reports", free: false, individual: true, bundle: true },
];

export default function PricingComparison() {
  return (
    <Card className="bg-white/80 backdrop-blur-sm border-2 border-purple-200 mb-8">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Compare Plans</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-slate-200">
                <th className="text-left py-3 px-4 font-semibold text-slate-900">Feature</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-900">Free Trial</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-900">Individual Plan</th>
                <th className="text-center py-3 px-4 font-semibold text-purple-700 bg-purple-50">Complete Bundle</th>
              </tr>
            </thead>
            <tbody>
              {features.map((feature, index) => (
                <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-700">{feature.name}</td>
                  <td className="py-3 px-4 text-center">
                    {feature.free ? (
                      <Check className="w-5 h-5 text-green-600 mx-auto" />
                    ) : (
                      <X className="w-5 h-5 text-slate-300 mx-auto" />
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {feature.individual === true ? (
                      <Check className="w-5 h-5 text-green-600 mx-auto" />
                    ) : feature.individual === false ? (
                      <X className="w-5 h-5 text-slate-300 mx-auto" />
                    ) : (
                      <span className="text-xs text-slate-600">{feature.individual}</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center bg-purple-50/50">
                    {feature.bundle ? (
                      <Check className="w-5 h-5 text-purple-600 mx-auto" />
                    ) : (
                      <X className="w-5 h-5 text-slate-300 mx-auto" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}