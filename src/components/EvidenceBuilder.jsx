import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, FileText, Lightbulb } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const annotationTypes = [
  { value: "fact", label: "Fact", color: "bg-blue-100 text-blue-700" },
  { value: "evidence", label: "Evidence", color: "bg-green-100 text-green-700" },
  { value: "precedent", label: "Precedent", color: "bg-purple-100 text-purple-700" },
  { value: "assumption", label: "Assumption", color: "bg-yellow-100 text-yellow-700" },
  { value: "counterpoint", label: "Counterpoint", color: "bg-red-100 text-red-700" },
  { value: "key_point", label: "Key Point", color: "bg-orange-100 text-orange-700" }
];

export default function EvidenceBuilder({ user, exerciseId, scenarioText }) {
  const [newAnnotation, setNewAnnotation] = useState({
    highlighted_text: "",
    note: "",
    annotation_type: "fact"
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: annotations = [] } = useQuery({
    queryKey: ['annotations', user?.email, exerciseId],
    queryFn: () => user && exerciseId 
      ? base44.entities.Annotation.filter({ user_email: user.email, exercise_id: exerciseId })
      : [],
    enabled: !!user && !!exerciseId,
    initialData: []
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Annotation.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['annotations'] });
      setNewAnnotation({ highlighted_text: "", note: "", annotation_type: "fact" });
      setShowAddForm(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Annotation.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['annotations'] });
    }
  });

  const handleAdd = () => {
    if (!newAnnotation.note.trim()) return;
    createMutation.mutate({
      user_email: user.email,
      exercise_id: exerciseId,
      ...newAnnotation,
      position: annotations.length
    });
  };

  return (
    <Card className="border-2 border-blue-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <CardTitle className="text-lg">Evidence & Notes</CardTitle>
          </div>
          <Button
            onClick={() => setShowAddForm(!showAddForm)}
            size="sm"
            variant="outline"
            className="border-blue-300"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Note
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200"
            >
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Highlight Text (Optional)</label>
                  <Textarea
                    value={newAnnotation.highlighted_text}
                    onChange={(e) => setNewAnnotation({...newAnnotation, highlighted_text: e.target.value})}
                    placeholder="Copy and paste relevant text from the scenario..."
                    rows={2}
                    className="bg-white"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-1 block">Type</label>
                  <Select
                    value={newAnnotation.annotation_type}
                    onValueChange={(value) => setNewAnnotation({...newAnnotation, annotation_type: value})}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {annotationTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1 block">Your Note</label>
                  <Textarea
                    value={newAnnotation.note}
                    onChange={(e) => setNewAnnotation({...newAnnotation, note: e.target.value})}
                    placeholder="Your analysis, observations, or references..."
                    rows={3}
                    className="bg-white"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setShowAddForm(false)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleAdd}
                    disabled={createMutation.isPending || !newAnnotation.note.trim()}
                    className="bg-blue-600 text-white"
                  >
                    Save Note
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {annotations.length === 0 && !showAddForm ? (
          <div className="text-center py-8 text-slate-500">
            <Lightbulb className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p>No notes yet. Start annotating to build your evidence!</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {annotations.map((annotation, index) => {
                const typeInfo = annotationTypes.find(t => t.value === annotation.annotation_type);
                return (
                  <motion.div
                    key={annotation.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-slate-50 p-4 rounded-lg border border-slate-200"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <Badge className={typeInfo?.color || "bg-slate-100"}>
                        {typeInfo?.label || annotation.annotation_type}
                      </Badge>
                      <Button
                        onClick={() => deleteMutation.mutate(annotation.id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-100 -mt-2 -mr-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    {annotation.highlighted_text && (
                      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-2 mb-2 text-sm text-slate-700 italic">
                        "{annotation.highlighted_text}"
                      </div>
                    )}
                    <p className="text-slate-700 text-sm">{annotation.note}</p>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  );
}