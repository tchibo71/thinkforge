import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function DataGeneration({ project, user }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [topic, setTopic] = useState("");
  const [quantity, setQuantity] = useState(10);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const queryClient = useQueryClient();

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError("Please enter a topic");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setSuccess(null);

    try {
      // SURGICAL PROMPT - Maximum clarity
      const prompt = `Generate EXACTLY ${quantity} distinct, realistic facts about: ${topic}

Domain: ${project.domain}
Difficulty: ${project.difficulty}
Project Context: "${project.title}"

STRICT REQUIREMENTS:
1. Return EXACTLY ${quantity} facts, no more, no less
2. Each fact must be:
   - A complete, standalone statement
   - Realistic and plausible for ${project.domain}
   - Appropriate complexity for ${project.difficulty} level
   - Distinct from all other facts (no duplicates)
3. Mix quantitative data (numbers, metrics) and qualitative observations
4. Make facts specific and actionable, not vague

DIFFICULTY GUIDELINES:
${project.difficulty === 'beginner' ? '- Simple, clear facts with obvious meaning\n- Basic relationships\n- Direct observations' : ''}
${project.difficulty === 'intermediate' ? '- Moderately complex facts\n- Some nuance and interdependencies\n- Mix of direct and inferred data' : ''}
${project.difficulty === 'advanced' ? '- Complex, multi-layered facts\n- Subtle relationships and edge cases\n- Requires deeper analysis' : ''}
${project.difficulty === 'expert' ? '- Highly sophisticated facts\n- Deep interconnections and hidden patterns\n- Systemic complexity and non-obvious relationships' : ''}

OUTPUT FORMAT (JSON):
{
  "facts": [
    "First specific fact about ${topic}",
    "Second specific fact about ${topic}",
    ... (${quantity} total)
  ]
}

CRITICAL: Return ONLY the JSON object. Each fact must be a simple string.`;

      console.log('[DataGen] Invoking LLM with prompt:', prompt);

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            facts: {
              type: "array",
              items: { type: "string" },
              minItems: quantity,
              maxItems: quantity
            }
          },
          required: ["facts"]
        }
      });

      console.log('[DataGen] LLM Response:', response);

      // VALIDATION - Ruthless error checking
      if (!response) {
        throw new Error('LLM returned null/undefined response');
      }

      if (!response.facts) {
        throw new Error('LLM response missing "facts" array');
      }

      if (!Array.isArray(response.facts)) {
        throw new Error('LLM response "facts" is not an array');
      }

      if (response.facts.length === 0) {
        throw new Error('LLM returned empty facts array');
      }

      if (response.facts.length !== quantity) {
        console.warn(`[DataGen] Expected ${quantity} facts, got ${response.facts.length}`);
      }

      // Filter out invalid facts
      const validFacts = response.facts.filter(f => 
        f && 
        typeof f === 'string' && 
        f.trim().length > 10 && // Minimum meaningful length
        f.trim().length < 1000 // Maximum reasonable length
      );

      if (validFacts.length === 0) {
        throw new Error('All generated facts were invalid (too short/long or wrong type)');
      }

      console.log('[DataGen] Valid facts:', validFacts.length);

      // TRANSFORM TO SCHEMA
      const newInputs = validFacts.map(factContent => ({
        content: factContent.trim(),
        source: `AI Generated: ${topic}`,
        timestamp: new Date().toISOString(),
        user_id: user.email,
        type: "generated",
        metadata: {
          generated_via: "data_generation_tab",
          topic: topic,
          requested_quantity: quantity,
          actual_batch_size: validFacts.length
        },
        provenance: {
          topic,
          difficulty: project.difficulty,
          domain: project.domain,
          generation_date: new Date().toISOString()
        }
      }));

      // UPDATE PROJECT
      const existingInputs = project.raw_inputs || [];
      const updatedInputs = [...existingInputs, ...newInputs];

      console.log('[DataGen] Updating project with', newInputs.length, 'new facts');

      const updatedProject = await base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: updatedInputs,
        status: "in_progress"
      });

      console.log('[DataGen] Project updated successfully');

      // UPDATE CACHE IMMEDIATELY
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis', user.email] });

      // SUCCESS
      setSuccess(`✓ Generated ${validFacts.length} facts! Total inputs: ${updatedInputs.length}`);
      setTopic("");
      setQuantity(10);

    } catch (error) {
      console.error('[DataGen] FATAL ERROR:', error);
      setError(error.message || 'Unknown error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          AI Fact Generator
        </CardTitle>
        <p className="text-sm text-slate-600">
          Generate realistic data inputs using AI (typically takes 5-15 seconds)
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Generation Failed:</strong> {error}
            </AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="bg-green-50 border-green-200 text-green-800">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        <div>
          <Label htmlFor="topic">Topic (be specific)</Label>
          <Input
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={project.domain === 'Business' ? 'e.g., SaaS pricing strategy' : 'e.g., Hospital emergency room workflow'}
            className="mt-2"
            disabled={isGenerating}
          />
          <p className="text-xs text-slate-500 mt-1">
            The more specific, the better the results
          </p>
        </div>

        <div>
          <Label>Quantity: {quantity} facts</Label>
          <Slider
            value={[quantity]}
            onValueChange={(val) => setQuantity(val[0])}
            min={5}
            max={50}
            step={5}
            className="mt-2"
            disabled={isGenerating}
          />
          <p className="text-xs text-slate-500 mt-1">
            Recommended: {project.difficulty === 'beginner' ? '5-15' : project.difficulty === 'intermediate' ? '10-25' : '20-50'}
          </p>
        </div>

        <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-4 rounded-lg border border-purple-200">
          <p className="text-sm font-medium text-purple-900 mb-2">Current Settings:</p>
          <div className="text-sm text-purple-700 space-y-1">
            <p>• Domain: <span className="font-semibold">{project.domain}</span></p>
            <p>• Difficulty: <span className="font-semibold capitalize">{project.difficulty}</span></p>
            <p>• Total Inputs: <span className="font-semibold">{(project.raw_inputs || []).length}</span></p>
          </div>
        </div>

        <Button
          onClick={handleGenerate}
          disabled={isGenerating || !topic.trim()}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 h-12 text-base font-semibold"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Generating {quantity} facts... (this may take 15-30 seconds)
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 mr-2" />
              Generate {quantity} Facts About "{topic || '...'}"
            </>
          )}
        </Button>

        {isGenerating && (
          <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
            <p className="text-sm text-blue-900">
              <strong>Processing...</strong> AI is generating your facts. This typically takes 10-30 seconds depending on quantity.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}