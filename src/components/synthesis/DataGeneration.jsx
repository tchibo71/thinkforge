import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";

export default function DataGeneration({ project, user }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [topic, setTopic] = useState("");
  const [quantity, setQuantity] = useState(10);
  const queryClient = useQueryClient();

  const difficultyGuidance = {
    beginner: 'simple, clear facts with obvious relationships',
    intermediate: 'moderately complex data with some nuance and interdependencies',
    advanced: 'complex, multi-layered information with subtle relationships and edge cases',
    expert: 'highly sophisticated data with deep interconnections, hidden patterns, and systemic complexity'
  };

  const handleGenerate = async () => {
    if (isGenerating || !topic.trim()) return;
    
    setIsGenerating(true);
    
    try {
      const prompt = `Generate exactly ${quantity} realistic, discrete data points for a ${project.domain} system at ${project.difficulty} level about: ${topic}

Context: Project titled "${project.title}"
Difficulty guidance: ${difficultyGuidance[project.difficulty]}

REQUIREMENTS:
1. Each data point must be a standalone fact, observation, or metric
2. Vary complexity appropriately for ${project.difficulty} level
3. Include a mix of quantitative and qualitative data
4. Make data contextually relevant to ${project.domain}
5. Ensure facts are realistic and plausible

CRITICAL: Return EXACTLY ${quantity} items in this JSON structure:
{
  "inputs": [
    {"content": "specific data point", "source": "AI Generated"},
    {"content": "another data point", "source": "AI Generated"}
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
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

      if (!response?.inputs || !Array.isArray(response.inputs) || response.inputs.length === 0) {
        throw new Error('LLM returned invalid or empty response');
      }

      const newInputs = response.inputs.map(inp => ({
        content: inp.content,
        source: inp.source || "AI Generated",
        timestamp: new Date().toISOString(),
        user_id: user.email,
        type: "generated",
        provenance: {
          topic,
          difficulty: project.difficulty,
          domain: project.domain,
          quantity_requested: quantity
        }
      }));

      const existingInputs = project.raw_inputs || [];
      const updatedProject = await base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: [...existingInputs, ...newInputs],
        status: "in_progress"
      });

      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      
      setTopic("");
      alert(`✓ Successfully generated ${newInputs.length} data points! Total: ${updatedProject.raw_inputs?.length || 0}`);
    } catch (error) {
      console.error('[DataGen] Error:', error);
      alert(`Generation failed: ${error.message}`);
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
          <Label htmlFor="topic">What topic or aspect would you like data about?</Label>
          <Input
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={`e.g., ${project.domain === 'Business' ? 'customer retention metrics, revenue streams' : 'system components, key variables'}...`}
            className="mt-2"
          />
        </div>

        <div>
          <Label>Quantity: {quantity} data points</Label>
          <Slider
            value={[quantity]}
            onValueChange={(val) => setQuantity(val[0])}
            min={5}
            max={50}
            step={5}
            className="mt-2"
          />
          <p className="text-xs text-slate-500 mt-1">
            Recommended: {project.difficulty === 'beginner' ? '5-10' : project.difficulty === 'intermediate' ? '10-20' : project.difficulty === 'advanced' ? '20-30' : '30-50'} for {project.difficulty} level
          </p>
        </div>

        <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-4 rounded-lg border border-purple-200">
          <p className="text-sm font-medium text-purple-900 mb-2">Generation Settings:</p>
          <div className="text-sm text-purple-700 space-y-1">
            <p>• Domain: <span className="font-semibold">{project.domain}</span></p>
            <p>• Difficulty: <span className="font-semibold capitalize">{project.difficulty}</span></p>
            <p>• Project: <span className="font-semibold">{project.title}</span></p>
          </div>
        </div>

        <Button
          onClick={handleGenerate}
          disabled={isGenerating || !topic.trim()}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating {quantity} data points...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Generate {quantity} Data Points
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}