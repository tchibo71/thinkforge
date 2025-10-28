
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function GenerateLegalExerciseDialog({ level, jurisdiction, state, onClose }) {
  const [topic, setTopic] = useState("");
  const [category, setCategory] = useState("general");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const queryClient = useQueryClient();

  const generateExercise = async () => {
    if (!topic.trim()) return;

    setIsGenerating(true);
    setError(null);
    
    try {
      const levelGuidance = {
        beginner: 'straightforward with simple facts',
        intermediate: 'moderate complexity',
        advanced: 'complex with multiple factors',
        expert: 'sophisticated novel questions'
      };

      const jurisdictionContext = jurisdiction === 'federal'
        ? 'US Federal law and statutes'
        : `${state} state law and statutes`;

      const prompt = `Create a ${level}-level legal reasoning exercise about: ${topic}

Context: ${jurisdictionContext}
Complexity: ${levelGuidance[level]}

CRITICAL CONTENT SAFETY RULES FOR LEGAL EXERCISES:
1. Focus on ANALYZING and UNDERSTANDING law, NOT circumventing or breaking it
2. Acceptable legal scenarios:
   - Contract disputes and interpretation
   - Tort liability analysis
   - Constitutional rights questions
   - Property law issues
   - Business formation and compliance
   - Estate planning
   - Employment law matters
   - Civil procedure questions
   
3. DO NOT create exercises about:
   - How to commit crimes without getting caught
   - How to evade law enforcement
   - How to hide illegal activity
   - Planning or executing illegal schemes
   - Exploiting legal loopholes for illegal purposes

4. If the topic involves criminal law, frame it from the perspective of:
   - Legal analysis and elements of crimes
   - Constitutional protections and rights
   - Prosecutorial considerations
   - Defense strategies within legal bounds
   - NOT as instructions for criminal activity

Create a realistic scenario with:
1. Clear title
2. Fact pattern (2-3 paragraphs with specific details)
3. Legal question to analyze
4. Sample answer using IRAC format
5. 3-5 key points for evaluation
6. 2-4 relevant legal citations

Return as JSON:
{
  "title": "string",
  "content": "string",
  "question": "string",
  "sample_answer": "string",
  "key_points": ["string"],
  "federal_code_references": ["string"]
}`;

      const generated = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            content: { type: "string" },
            question: { type: "string" },
            sample_answer: { type: "string" },
            key_points: { 
              type: "array",
              items: { type: "string" }
            },
            federal_code_references: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      if (!generated || !generated.title || !generated.content) {
        throw new Error("Invalid response from AI");
      }

      await base44.entities.Exercise.create({
        title: generated.title,
        type: 'legal_reasoning',
        level,
        content: generated.content,
        question: generated.question,
        sample_answer: generated.sample_answer,
        key_points: generated.key_points || [],
        federal_code_references: generated.federal_code_references || []
      });

      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      onClose();
      
    } catch (err) {
      console.error("Error:", err);
      setError("Failed to generate exercise. Please try a simpler topic or try again.");
    }
    
    setIsGenerating(false);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Generate Legal Exercise
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="w-4 h-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div>
            <Label htmlFor="category">Practice Area</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General Law</SelectItem>
                <SelectItem value="contracts">Contracts</SelectItem>
                <SelectItem value="torts">Torts</SelectItem>
                <SelectItem value="property">Property</SelectItem>
                <SelectItem value="estate">Estate Planning</SelectItem>
                <SelectItem value="business">Business Law</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="topic">Specific Topic</Label>
            <Input
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Negligence in car accidents, Contract breach..."
              className="mt-2"
            />
          </div>

          <div className="text-sm text-slate-600 bg-amber-50 p-3 rounded-lg border border-amber-200">
            <p className="font-medium mb-1">Exercise Details:</p>
            <p>• Level: {level}</p>
            <p>• Area: {category}</p>
            <p>• Based on: {jurisdiction === 'federal' ? 'US Federal Law' : `${state} State Law`}</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isGenerating}>
            Cancel
          </Button>
          <Button 
            onClick={generateExercise}
            disabled={isGenerating || !topic.trim()}
            className="bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
