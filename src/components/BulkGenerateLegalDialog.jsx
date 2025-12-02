import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Search, AlertCircle, Scale, CheckCircle2, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function BulkGenerateLegalDialog({ jurisdiction, state, onClose }) {
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Query all pre-written legal exercises from database
  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ['allLegalExercises'],
    queryFn: () => base44.entities.Exercise.filter({ type: 'legal_reasoning' }),
  });

  // Group by level
  const exercisesByLevel = {
    beginner: exercises.filter(e => e.level === 'beginner'),
    intermediate: exercises.filter(e => e.level === 'intermediate'),
    advanced: exercises.filter(e => e.level === 'advanced'),
    expert: exercises.filter(e => e.level === 'expert'),
  };

  const toggleSelection = (id) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const selectAll = () => {
    setSelectedIds(new Set(exercises.map(e => e.id)));
  };

  const selectNone = () => {
    setSelectedIds(new Set());
  };

  const handleConfirm = () => {
    const selected = exercises.filter(e => selectedIds.has(e.id));
    onClose(selected);
  };

  return (
    <Dialog open={true} onOpenChange={() => onClose(null)}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Search className="w-6 h-6 text-amber-600" />
            Browse Legal Exercises
          </DialogTitle>
          <DialogDescription>
            Select exercises from the database for {jurisdiction === 'federal' ? 'US Federal Law' : `${state} state law`}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between py-2 border-b">
          <div className="text-sm text-slate-600">
            {selectedIds.size} of {exercises.length} selected
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={selectAll}>
              Select All
            </Button>
            <Button variant="ghost" size="sm" onClick={selectNone}>
              Clear
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 mt-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
              <span className="ml-3 text-slate-600">Loading exercises...</span>
            </div>
          ) : exercises.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Scale className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <p className="text-lg">No legal exercises in database yet.</p>
              <p className="text-sm mt-2">Please add exercises to the database first.</p>
            </div>
          ) : (
            <div className="space-y-6 pr-4">
              {Object.entries(exercisesByLevel).map(([level, levelExercises]) => (
                levelExercises.length > 0 && (
                  <div key={level}>
                    <h3 className="font-semibold text-slate-900 capitalize mb-3 flex items-center gap-2">
                      <Badge className={
                        level === 'beginner' ? 'bg-green-100 text-green-700' :
                        level === 'intermediate' ? 'bg-blue-100 text-blue-700' :
                        level === 'advanced' ? 'bg-purple-100 text-purple-700' :
                        'bg-orange-100 text-orange-700'
                      }>
                        {level}
                      </Badge>
                      <span className="text-sm text-slate-500">({levelExercises.length} exercises)</span>
                    </h3>
                    <div className="space-y-2">
                      {levelExercises.map((exercise) => (
                        <Card 
                          key={exercise.id}
                          className={`cursor-pointer transition-all ${
                            selectedIds.has(exercise.id) 
                              ? 'border-2 border-amber-500 bg-amber-50' 
                              : 'hover:border-amber-300'
                          }`}
                          onClick={() => toggleSelection(exercise.id)}
                        >
                          <CardContent className="p-3">
                            <div className="flex items-start gap-3">
                              <Checkbox
                                checked={selectedIds.has(exercise.id)}
                                onCheckedChange={() => toggleSelection(exercise.id)}
                                className="mt-1"
                              />
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-slate-900 truncate">{exercise.title}</h4>
                                <p className="text-sm text-slate-600 line-clamp-1 mt-1">{exercise.content}</p>
                              </div>
                              {selectedIds.has(exercise.id) && (
                                <CheckCircle2 className="w-5 h-5 text-amber-600 flex-shrink-0" />
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="flex gap-3 pt-4 border-t mt-4">
          <Button variant="outline" onClick={() => onClose(null)} className="flex-1">
            Cancel
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={selectedIds.size === 0}
            className="flex-1 bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white"
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            View {selectedIds.size} Exercise{selectedIds.size !== 1 ? 's' : ''}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}