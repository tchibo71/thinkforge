import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Sparkles, Upload } from "lucide-react";
import { LEVEL_DISPLAY } from "@/lib/levels";

const LEVELS = ["novice", "beginner", "intermediate_low", "intermediate_advanced", "advanced", "master", "grand_master"];

export default function GenerateProtocolExerciseDialog({ protocolType, level, onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [userScenario, setUserScenario] = useState("");
  const [useCustom, setUseCustom] = useState(false);
  const queryClient = useQueryClient();

  const levelGuidance = {
    novice: "very simple, single-variable, everyday situation",
    beginner: "simple, familiar situation with one clear system to analyze",
    intermediate_low: "moderately complex, some ambiguity, 2-3 interacting factors",
    intermediate_advanced: "complex, multiple stakeholders, competing interests",
    advanced: "highly complex, systemic, with ethical dimensions and uncertainty",
    master: "real-world expert-level complexity, cascading effects, incomplete data",
    grand_master: "elite: second-order effects, severe ethical tensions, no clear answer"
  };

  const generate = async () => {
    setIsGenerating(true);

    const scenario = useCustom && userScenario.trim() ? userScenario.trim() : null;

    const prompt = scenario
      ? `Create a ${protocolType === "rudy" ? "Rudy Protocol (systems thinking)" : "Gap Protocol (knowledge gap)"} exercise at the "${level}" level using this scenario:

"${scenario}"

Generate step-by-step guidance so a student can practice the protocol on this scenario.`
      : `Create one ${protocolType === "rudy" ? "Rudy Protocol (systems thinking)" : "Gap Protocol (knowledge gap)"} exercise at the "${level}" difficulty level.

Difficulty guidance: ${levelGuidance[level]}

The scenario should be concrete and from real life — a system, rule, institution, process, or mechanism that a person might encounter. Not abstract.

Generate the full exercise including per-step sample answers.`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          domain: { type: "string" },
          scenario: { type: "string" },
          is_timed: { type: "boolean" },
          step_time_seconds: { type: "integer" },
          step_guidance: {
            type: "array",
            items: {
              type: "object",
              properties: {
                step: { type: "integer" },
                label: { type: "string" },
                sample_answer: { type: "string" },
                key_points: { type: "array", items: { type: "string" } }
              }
            }
          }
        }
      }
    });

    await base44.entities.ProtocolExercise.create({
      protocol_type: protocolType,
      level,
      title: result.title,
      domain: result.domain || "General",
      scenario: scenario || result.scenario,
      step_guidance: result.step_guidance || [],
      is_timed: result.is_timed ?? (["advanced", "master", "grand_master"].includes(level)),
      step_time_seconds: result.step_time_seconds || 120
    });

    queryClient.invalidateQueries({ queryKey: ["protocolExercises"] });
    setIsGenerating(false);
    onClose();
  };

  return (
    <Dialog open={true} onOpenChange={!isGenerating ? onClose : undefined}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-500" />
            Generate {protocolType === "rudy" ? "Rudy" : "Gap"} Protocol Exercise
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-slate-50 p-3 rounded-lg text-sm text-slate-600">
            Level: <span className="font-semibold text-purple-700">{LEVEL_DISPLAY[level]}</span> · {levelGuidance[level]}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setUseCustom(false)}
              className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${!useCustom ? "bg-purple-600 text-white border-purple-600" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}
            >
              <Sparkles className="w-4 h-4 inline mr-1" />
              AI-generated scenario
            </button>
            <button
              onClick={() => setUseCustom(true)}
              className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${useCustom ? "bg-purple-600 text-white border-purple-600" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}
            >
              <Upload className="w-4 h-4 inline mr-1" />
              Use my scenario
            </button>
          </div>

          {useCustom && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Paste your scenario</label>
              <Textarea
                value={userScenario}
                onChange={e => setUserScenario(e.target.value)}
                placeholder="Describe the system, situation, or concept you want to analyze using the protocol..."
                className="min-h-[120px]"
              />
            </div>
          )}

          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose} disabled={isGenerating} className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={generate}
              disabled={isGenerating || (useCustom && !userScenario.trim())}
              className="flex-1 bg-gradient-to-r from-purple-500 to-blue-600 text-white"
            >
              {isGenerating ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</>
              ) : (
                <><Sparkles className="w-4 h-4 mr-2" />Generate</>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}