import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export default function DataGeneration({ project, user }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [prompt, setPrompt] = useState("");
  const queryClient = useQueryClient();

  const handleGenerate = async () => {
    if (isGenerating) return;
    
    setIsGenerating(true);
    
    try {
      const quantityMatch = prompt.match(/(\d+)\s*(?:data points?|items?|facts?|observations?)/i);
      const quantity = quantityMatch ? parseInt(quantityMatch[1]) : 10;
      
      console.log(`[DataGen] Starting generation for ${quantity} data points`);
      console.log(`[DataGen] Project ID: ${project.id}, Domain: ${project.domain}, Difficulty: ${project.difficulty}`);
      
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate ${quantity} realistic data points for a ${project.domain} system at ${project.difficulty} level about "${project.title}". 

${prompt ? `User guidance: ${prompt}` : ''}

Return JSON with this exact structure: {"inputs": [{"content": "data point 1", "source": "AI Generated"}, {"content": "data point 2", "source": "AI Generated"}]}`,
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
                },
                required: ["content", "source"]
              }
            }
          },
          required: ["inputs"]
        }
      });

      console.log('[DataGen] LLM Response received:', JSON.stringify(response, null, 2));

      if (!response?.inputs || !Array.isArray(response.inputs) || response.inputs.length === 0) {
        console.error('[DataGen] Invalid response structure:', response);
        throw new Error('LLM returned invalid or empty response');
      }

      const newInputs = response.inputs.map(inp => ({
        content: inp.content,
        source: inp.source || "AI Generated",
        timestamp: new Date().toISOString(),
        user_id: user.email,
        type: "generated"
      }));

      console.log('[DataGen] Formatted inputs to save:', newInputs);

      const existingInputs = project.raw_inputs || [];
      console.log('[DataGen] Existing inputs count:', existingInputs.length);
      
      const updatedProject = await base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: [...existingInputs, ...newInputs],
        status: "in_progress"
      });

      console.log('[DataGen] Database update response:', updatedProject);
      console.log('[DataGen] New total inputs:', updatedProject.raw_inputs?.length || 0);

      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      
      setPrompt("");
      alert(`✓ Successfully generated and saved ${newInputs.length} data points! Total: ${updatedProject.raw_inputs?.length || 0}`);
    } catch (error) {
      console.error('[DataGen] COMPLETE ERROR:', error);
      console.error('[DataGen] Error stack:', error.stack);
      alert(`ERROR: ${error.message || 'Unknown error occurred'}\n\nCheck browser console for details.`);
    } finally {
      setIsGenerating(false);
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