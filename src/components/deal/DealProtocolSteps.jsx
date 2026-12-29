import React from "react";
import { CheckCircle2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DEAL_STEPS, isStepComplete } from "@/lib/dealBehindDeal";

export default function DealProtocolSteps({ responses, onChange, disabled }) {
  return (
    <div className="space-y-4">
      {DEAL_STEPS.map((step) => (
        <section key={step.number} className="space-y-3 rounded-lg border p-4">
          <div>
            <h4 className="flex items-center gap-2 font-semibold text-slate-900">
              {step.number}. {step.label}
              {isStepComplete(step, responses) && <CheckCircle2 className="h-4 w-4 text-green-600" />}
            </h4>
            <p className="text-sm text-slate-600">{step.prompt}</p>
          </div>
          {step.fields.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <Label htmlFor={field.key} className={field.label ? "" : "sr-only"}>
                {field.label || step.label}
              </Label>
              <Textarea
                id={field.key}
                value={responses[field.key] || ""}
                onChange={(e) => onChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                disabled={disabled}
                className="text-base"
              />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}