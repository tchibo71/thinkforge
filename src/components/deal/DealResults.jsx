import React from "react";
import { Progress } from "@/components/ui/progress";
import { DEAL_STEPS } from "@/lib/dealBehindDeal";

export default function DealResults({ result }) {
  const { missed = [], stronger_version, protocol_feedback = {} } = result.deal_evaluation || {};

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg bg-green-50 p-4">
        <h3 className="font-semibold text-green-900">Your Score: {result.score}%</h3>
        <Progress value={result.score} />
        <p className="whitespace-pre-wrap text-sm text-slate-700">{result.ai_feedback}</p>
      </div>
      {missed.length > 0 && (
        <section className="space-y-2 rounded-lg bg-amber-50 p-4">
          <h3 className="font-semibold text-amber-900">What you missed</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            {missed.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
        </section>
      )}
      {stronger_version && (
        <section className="space-y-2 rounded-lg bg-teal-50 p-4">
          <h3 className="font-semibold text-teal-900">A stronger version</h3>
          <p className="whitespace-pre-wrap text-sm text-slate-700">{stronger_version}</p>
        </section>
      )}
      {DEAL_STEPS.map((step) => (
        <section key={step.number} className="space-y-2 rounded-lg border p-4">
          <h4 className="font-semibold text-slate-900">{step.number}. {step.label}</h4>
          {step.fields.map((field) => (
            <p key={field.key} className="whitespace-pre-wrap text-sm text-slate-600">
              {field.label && <span className="font-medium">{field.label}: </span>}
              {result.protocol_responses?.[field.key] || "Skipped"}
            </p>
          ))}
          {protocol_feedback[step.feedbackKey] && (
            <p className="rounded-md bg-teal-50 p-3 text-sm text-slate-800">{protocol_feedback[step.feedbackKey]}</p>
          )}
        </section>
      ))}
      {result.protocol_responses?.analysis && (
        <section className="space-y-2 rounded-lg border p-4">
          <h4 className="font-semibold text-slate-900">Additional analysis</h4>
          <p className="whitespace-pre-wrap text-sm text-slate-600">{result.protocol_responses.analysis}</p>
        </section>
      )}
    </div>
  );
}