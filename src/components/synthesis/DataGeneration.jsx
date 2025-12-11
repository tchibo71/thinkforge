import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export default function DataGeneration({ project, user }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [prompt, setPrompt] = useState("");
  const queryClient = useQueryClient();

  const addInputsMutation = useMutation({
    mutationFn: async (newInputs) => {
      const existingInputs = project.raw_inputs || [];
      const updated = await base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: [...existingInputs, ...newInputs],
        status: "in_progress"
      });
      return updated;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis', user.email] });
      setPrompt("");
      setIsGenerating(false);
      alert(`Successfully generated ${variables.length} data points!`);
    },
    onError: (error) => {
      console.error("Update error:", error);
      setIsGenerating(false);
      alert(`Failed to save data: ${error.message}`);
    }
  });

  const handleGenerate = async () => {
    if (isGenerating) return;
    
    setIsGenerating(true);
    
    try {
      const quantityMatch = prompt.match(/(\d+)\s*(?:data points?|items?|facts?|observations?)/i);
      const quantity = quantityMatch ? parseInt(quantityMatch[1]) : 10;
      
      const generationPrompt = `You are an expert systems analyst for domain "${project.domain}" at "${project.difficulty}" level.

User request: ${prompt || 'Generate realistic domain-specific data points'}

Generate EXACTLY ${quantity} discrete, realistic data points relevant to "${project.title}".

Return JSON: {"inputs": [{"content": "specific fact or observation", "source": "AI Generated"}]}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: generationPrompt,
        response_json_schema: {
          type: "object",
          properties: {
            inputs: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  content: { type: "string" },
                  source: { type: "string" }
                }
              }
            }
          }
        }
      });

      const newInputs = response.inputs.map(inp => ({
        content: inp.content,
        source: inp.source || "AI Generated",
        timestamp: new Date().toISOString(),
        user_id: user.email,
        type: "generated"
      }));

      addInputsMutation.mutate(newInputs);
    } catch (error) {
      console.error("Generation error:", error);
      setIsGenerating(false);
      alert(`AI generation failed: ${error.message || 'Unknown error'}`);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          AI Data Generation
        </CardTitle>
        <p className="text-sm text-slate-600">
          Generate realistic data inputs for your synthesis project using AI
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label>Generation Guidance (optional)</Label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Provide specific guidance for what kind of data to generate..."
            className="min-h-[100px]"
          />
        </div>

        <Button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Data Inputs
            </>
          )}
        </Button>

        <div className="bg-indigo-50 p-4 rounded-lg">
          <p className="text-sm text-indigo-900 font-medium mb-2">AI will generate:</p>
          <ul className="text-sm text-indigo-700 space-y-1 list-disc list-inside">
            <li>5-10 realistic data points for {project.domain}</li>
            <li>Contextually appropriate for {project.difficulty} level</li>
            <li>Ready for categorization and analysis</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}