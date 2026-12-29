import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import DealProtocolSteps from "./DealProtocolSteps";

export default function DealAnswerForm({ required, responses, onResponseChange, analysis, onAnalysisChange, disabled }) {
  const [showSteps, setShowSteps] = useState(true);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-slate-600">
          {required
            ? "Complete all six steps to submit."
            : "The steps are optional at this level, but recommended. All six are still evaluated, so cover any you skip in your analysis."}
        </p>
        {!required && (
          <Button type="button" variant="outline" size="sm" onClick={() => setShowSteps(!showSteps)}>
            {showSteps ? <ChevronUp /> : <ChevronDown />}
            {showSteps ? "Hide steps" : "Show steps"}
          </Button>
        )}
      </div>
      {(required || showSteps) && (
        <DealProtocolSteps responses={responses} onChange={onResponseChange} disabled={disabled} />
      )}
      <div className="space-y-2">
        <Label htmlFor="deal-analysis">Additional analysis (optional)</Label>
        <Textarea
          id="deal-analysis"
          value={analysis}
          onChange={(e) => onAnalysisChange(e.target.value)}
          placeholder="Anything else you noticed, in your own words..."
          disabled={disabled}
          className="min-h-[140px] text-base"
        />
      </div>
    </div>
  );
}