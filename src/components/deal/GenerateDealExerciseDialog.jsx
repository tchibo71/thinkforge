import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEAL_TYPE } from "@/lib/dealBehindDeal";
import { buildDealGenerationPrompt, DEAL_GENERATION_SCHEMA } from "@/lib/dealBehindDealPrompts";
import { LEVELS, LEVEL_DISPLAY } from "@/lib/levels";

export default function GenerateDealExerciseDialog({ initialLevel, onGenerated, onClose }) {
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState(initialLevel);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  const generate = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const { title, content, question, sample_answer, key_points } = await base44.integrations.Core.InvokeLLM({
        prompt: buildDealGenerationPrompt(topic.trim(), level),
        response_json_schema: DEAL_GENERATION_SCHEMA,
      });
      await base44.entities.Exercise.create({
        type: DEAL_TYPE, level, title, content, question, sample_answer, key_points,
      });
      queryClient.invalidateQueries({ queryKey: ["exercises"] });
      onGenerated(level);
    } catch (err) {
      console.error("Error generating Real Deal exercise:", err);
      setError("The exercise couldn't be generated. Please try again.");
      setIsGenerating(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !isGenerating && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generate Real Deal Exercise</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="deal-topic">Topic or situation</Label>
            <Input
              id="deal-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Free trials, beach chair rentals, job interviews..."
              disabled={isGenerating}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="deal-level">Level</Label>
            <Select value={level} onValueChange={setLevel} disabled={isGenerating}>
              <SelectTrigger id="deal-level"><SelectValue /></SelectTrigger>
              <SelectContent>
                {LEVELS.map((value) => (
                  <SelectItem key={value} value={value}>{LEVEL_DISPLAY[value]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={isGenerating}>Cancel</Button>
          <Button onClick={generate} disabled={isGenerating || !topic.trim()} className="bg-teal-600 text-white hover:bg-teal-700">
            {isGenerating ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {isGenerating ? "Generating..." : "Generate Exercise"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}