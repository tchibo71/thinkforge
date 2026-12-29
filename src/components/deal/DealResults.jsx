import React from "react";
import { Progress } from "@/components/ui/progress";
import { DEAL_STEPS } from "@/lib/dealBehindDeal";

export default function DealResults({ result }) {
  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg bg-green-50 p-4">
        <h3 className="font-semibold text-green-900">Your Score: {result.score}%</h3>
        <Progress value={result.score} />
        <p className="whitespace-pre-wrap text-sm text-slate-700">{result.ai_feedback}</p>
      </div>
      {DEAL_STEPS.map((step) => {
        const stepScore = result.step_scores?.find((s) => s.step === step.number);
        return (
          <section key={step.number} className="space-y-2 rounded-lg border p-4">
            <div className="flex justify-between gap-3 font-semibold text-slate-900">
              <h4>{step.number}. {step.label}</h4>
              {stepScore && <span>{stepScore.score}%</span>}
            </div>
            {step.fields.map((field) => (
              <p key={field.key} className="whitespace-pre-wrap text-sm text-slate-600">
                {field.label && <span className="font-medium">{field.label}: </span>}
                {result.protocol_responses?.[field.key] || "Skipped"}
              </p>
            ))}
            {stepScore && <p className="rounded-md bg-teal-50 p-3 text-sm text-slate-800">{stepScore.feedback}</p>}
          </section>
        );
      })}
      {result.protocol_responses?.analysis && (
        <section className="space-y-2 rounded-lg border p-4">
          <h4 className="font-semibold text-slate-900">Additional analysis</h4>
          <p className="whitespace-pre-wrap text-sm text-slate-600">{result.protocol_responses.analysis}</p>
        </section>
      )}
    </div>
  );
}