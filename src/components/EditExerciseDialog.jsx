import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Save, Plus, X, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function EditExerciseDialog({ exercise, onClose }) {
  const [editedExercise, setEditedExercise] = useState({
    title: exercise.title,
    content: exercise.content,
    question: exercise.question,
    sample_answer: exercise.sample_answer,
    key_points: exercise.key_points || []
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [hasModifications, setHasModifications] = useState(false);
  const queryClient = useQueryClient();

  const handleFieldChange = (field, value) => {
    setEditedExercise(prev => ({ ...prev, [field]: value }));
    if (field === 'content' || field === 'question') {
      setHasModifications(true);
    }
  };

  const regenerateAnswerAndKeyPoints = async () => {
    setIsRegenerating(true);
    try {
      const levelGuidance = {
        beginner: 'simple, straightforward analysis with clear reasoning',
        intermediate: 'moderately detailed analysis considering multiple factors',
        advanced: 'comprehensive analysis with nuanced understanding of complexities',
        expert: 'sophisticated analysis demonstrating expert-level critical thinking'
      };

      const typeGuidance = exercise.type === 'deal_behind_deal'
        ? 'This is a "Real Deal" exercise on incentives and second-order thinking. Label the sample answer by its six steps: 1. Surface Deal, 2. Real Deal, 3. Incentive Map, 4. And Then What? (an immediate consequence, then a second-order one), 5. Friction & Real Behavior, 6. Action.'
        : exercise.type === 'scenario_analysis'
        ? 'This is a scenario analysis exercise where the student should think through a complex situation, consider multiple perspectives, identify key issues, and propose thoughtful solutions or conclusions.'
        : 'This is a logic rules exercise where the student should identify logical fallacies, evaluate reasoning, assess evidence, and explain why arguments are valid or invalid.';

      const prompt = `You are an expert educator creating a model answer for a critical thinking exercise.

Exercise Type: ${exercise.type}
Level: ${exercise.level} (${levelGuidance[exercise.level]})
${typeGuidance}

Modified Content/Scenario:
${editedExercise.content}

Modified Question:
${editedExercise.question}

Based on these modifications, generate:
1. A comprehensive sample answer that demonstrates excellent critical thinking appropriate for the ${exercise.level} level
2. 4-6 key points that a good student answer should cover

The sample answer should:
- Directly address the modified question
- Reference specific details from the modified content
- Demonstrate the level of analysis expected at the ${exercise.level} level
- Be clear, well-structured, and educational

Return as JSON:
{
  "sample_answer": "...",
  "key_points": ["...", "...", "..."]
}`;

      const regenerated = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            sample_answer: { type: "string" },
            key_points: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      setEditedExercise(prev => ({
        ...prev,
        sample_answer: regenerated.sample_answer,
        key_points: regenerated.key_points
      }));
      setHasModifications(false);
    } catch (error) {
      console.error("Error regenerating answer:", error);
    }
    setIsRegenerating(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await base44.entities.Exercise.update(exercise.id, editedExercise);
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      onClose();
    } catch (error) {
      console.error("Error updating exercise:", error);
    }
    setIsSaving(false);
  };

  const addKeyPoint = () => {
    setEditedExercise(prev => ({
      ...prev,
      key_points: [...prev.key_points, ""]
    }));
  };

  const updateKeyPoint = (index, value) => {
    setEditedExercise(prev => ({
      ...prev,
      key_points: prev.key_points.map((point, i) => i === index ? value : point)
    }));
  };

  const removeKeyPoint = (index) => {
    setEditedExercise(prev => ({
      ...prev,
      key_points: prev.key_points.filter((_, i) => i !== index)
    }));
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Edit Exercise</DialogTitle>
          <p className="text-sm text-slate-600">
            Make modifications to customize this exercise for classroom discussions
          </p>
        </DialogHeader>

        <div className="space-y-6">
          {hasModifications && (
            <Alert className="bg-blue-50 border-blue-200">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                You've modified the content or question. Click "Regenerate Answer & Key Points" to update the sample answer based on your changes.
              </AlertDescription>
            </Alert>
          )}

          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={editedExercise.title}
              onChange={(e) => handleFieldChange('title', e.target.value)}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="content">Content / Scenario</Label>
            <Textarea
              id="content"
              value={editedExercise.content}
              onChange={(e) => handleFieldChange('content', e.target.value)}
              className="mt-2 min-h-[200px]"
              placeholder="Modify the scenario or content here..."
            />
          </div>

          <div>
            <Label htmlFor="question">Question / Task</Label>
            <Textarea
              id="question"
              value={editedExercise.question}
              onChange={(e) => handleFieldChange('question', e.target.value)}
              className="mt-2 min-h-[100px]"
              placeholder="Modify the question or task here..."
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={regenerateAnswerAndKeyPoints}
              disabled={isRegenerating || !editedExercise.content || !editedExercise.question}
              variant="outline"
              className="border-purple-300 text-purple-700 hover:bg-purple-50"
            >
              {isRegenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Regenerating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Regenerate Answer & Key Points
                </>
              )}
            </Button>
          </div>

          <div className="border-t pt-6">
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-4 rounded-lg mb-4">
              <p className="text-sm text-slate-700">
                <strong>Note:</strong> The sample answer and key points below will be used by AI to evaluate student responses. After modifying the content or question above, regenerate these to ensure they align with your changes.
              </p>
            </div>

            <div>
              <Label htmlFor="sample_answer">Sample Answer</Label>
              <Textarea
                id="sample_answer"
                value={editedExercise.sample_answer}
                onChange={(e) => handleFieldChange('sample_answer', e.target.value)}
                className="mt-2 min-h-[150px]"
                placeholder="Sample answer will appear here after regeneration..."
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Key Points</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addKeyPoint}
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Point
              </Button>
            </div>
            <div className="space-y-2">
              {editedExercise.key_points.length > 0 ? (
                editedExercise.key_points.map((point, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      value={point}
                      onChange={(e) => updateKeyPoint(index, e.target.value)}
                      placeholder={`Key point ${index + 1}`}
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => removeKeyPoint(index)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500 text-center py-4 bg-slate-50 rounded-lg">
                  Key points will appear here after regeneration
                </p>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={isSaving || isRegenerating}
            className="bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}