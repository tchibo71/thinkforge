import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function InputIngestion({ project, user }) {
  const [content, setContent] = useState("");
  const [source, setSource] = useState("");
  const queryClient = useQueryClient();

  const addInputMutation = useMutation({
    mutationFn: async (newInput) => {
      const existingInputs = project.raw_inputs || [];
      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: [...existingInputs, newInput],
        status: "in_progress"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      setContent("");
      setSource("");
    }
  });

  const deleteInputMutation = useMutation({
    mutationFn: async (index) => {
      const existingInputs = project.raw_inputs || [];
      const updated = existingInputs.filter((_, i) => i !== index);
      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: updated
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const handleAdd = () => {
    if (!content.trim()) return;
    
    addInputMutation.mutate({
      content: content.trim(),
      source: source.trim() || "Manual Entry",
      timestamp: new Date().toISOString()
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Input Ingestion
          </CardTitle>
          <p className="text-sm text-slate-600">Add discrete data points, facts, or information elements</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Content</Label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Enter data, facts, observations, or information..."
              className="min-h-[120px]"
            />
          </div>

          <div>
            <Label>Source (optional)</Label>
            <Input
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="e.g., Report, Meeting Notes, Research"
            />
          </div>

          <Button 
            onClick={handleAdd}
            disabled={addInputMutation.isPending || !content.trim()}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Input
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ingested Inputs ({(project.raw_inputs || []).length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(project.raw_inputs || []).map((input, index) => (
              <div key={index} className="p-4 bg-slate-50 rounded-lg border flex justify-between">
                <div className="flex-1">
                  <p className="text-sm text-slate-700 mb-2">{input.content}</p>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-xs">{input.source}</Badge>
                    <Badge variant="outline" className="text-xs">
                      {new Date(input.timestamp).toLocaleDateString()}
                    </Badge>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteInputMutation.mutate(index)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            {(project.raw_inputs || []).length === 0 && (
              <p className="text-center text-slate-500 py-8">No inputs added yet</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}