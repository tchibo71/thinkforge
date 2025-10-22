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
import { Loader2, Save, Plus, X } from "lucide-react";

export default function EditExerciseDialog({ exercise, onClose }) {
  const [editedExercise, setEditedExercise] = useState({
    title: exercise.title,
    content: exercise.content,
    question: exercise.question,
    sample_answer: exercise.sample_answer,
    key_points: exercise.key_points || []
  });
  const [isSaving, setIsSaving] = useState(false);
  const queryClient = useQueryClient();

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
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={editedExercise.title}
              onChange={(e) => setEditedExercise(prev => ({ ...prev, title: e.target.value }))}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="content">Content / Scenario</Label>
            <Textarea
              id="content"
              value={editedExercise.content}
              onChange={(e) => setEditedExercise(prev => ({ ...prev, content: e.target.value }))}
              className="mt-2 min-h-[200px]"
            />
          </div>

          <div>
            <Label htmlFor="question">Question / Task</Label>
            <Textarea
              id="question"
              value={editedExercise.question}
              onChange={(e) => setEditedExercise(prev => ({ ...prev, question: e.target.value }))}
              className="mt-2 min-h-[100px]"
            />
          </div>

          <div>
            <Label htmlFor="sample_answer">Sample Answer</Label>
            <Textarea
              id="sample_answer"
              value={editedExercise.sample_answer}
              onChange={(e) => setEditedExercise(prev => ({ ...prev, sample_answer: e.target.value }))}
              className="mt-2 min-h-[150px]"
            />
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
              {editedExercise.key_points.map((point, index) => (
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
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={isSaving}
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