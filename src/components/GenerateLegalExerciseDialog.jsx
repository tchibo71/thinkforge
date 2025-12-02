import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Search, AlertCircle, Scale, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function GenerateLegalExerciseDialog({ level, jurisdiction, state, onClose }) {
  const [category, setCategory] = useState("all");
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [error, setError] = useState(null);

  // Query pre-written exercises from database
  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ['legalExercises', level, jurisdiction, state, category],
    queryFn: async () => {
      const filter = { 
        type: 'legal_reasoning',
        level: level
      };
      const results = await base44.entities.Exercise.filter(filter);
      
      // Filter by category if specified
      if (category !== 'all') {
        return results.filter(ex => 
          ex.title?.toLowerCase().includes(category.toLowerCase()) ||
          ex.content?.toLowerCase().includes(category.toLowerCase())
        );
      }
      return results;
    },
  });

  const handleSelect = (exercise) => {
    setSelectedExercise(exercise);
  };

  const handleConfirm = () => {
    if (selectedExercise) {
      onClose(selectedExercise);
    }
  };

  return (
    <Dialog open={true} onOpenChange={() => onClose(null)}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="w-5 h-5 text-amber-600" />
            Find Legal Exercise
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="w-4 h-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="category">Practice Area</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Areas</SelectItem>
                  <SelectItem value="contract">Contracts</SelectItem>
                  <SelectItem value="tort">Torts</SelectItem>
                  <SelectItem value="property">Property</SelectItem>
                  <SelectItem value="estate">Estate Planning</SelectItem>
                  <SelectItem value="business">Business Law</SelectItem>
                  <SelectItem value="employment">Employment</SelectItem>
                  <SelectItem value="constitutional">Constitutional</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="text-sm text-slate-600 bg-amber-50 p-3 rounded-lg border border-amber-200">
            <p className="font-medium mb-1">Filter Settings:</p>
            <p>• Level: {level}</p>
            <p>• Jurisdiction: {jurisdiction === 'federal' ? 'US Federal Law' : `${state} State Law`}</p>
            <p>• Found: {exercises.length} exercise(s)</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto mt-4 space-y-3 min-h-[200px]">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
              <span className="ml-2 text-slate-600">Searching database...</span>
            </div>
          ) : exercises.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Scale className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>No exercises found for this filter.</p>
              <p className="text-sm">Try adjusting your practice area or level.</p>
            </div>
          ) : (
            exercises.map((exercise) => (
              <Card 
                key={exercise.id}
                className={`cursor-pointer transition-all ${
                  selectedExercise?.id === exercise.id 
                    ? 'border-2 border-amber-500 bg-amber-50' 
                    : 'hover:border-amber-300'
                }`}
                onClick={() => handleSelect(exercise)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold text-slate-900">{exercise.title}</h4>
                      <p className="text-sm text-slate-600 mt-1 line-clamp-2">{exercise.content}</p>
                    </div>
                    {selectedExercise?.id === exercise.id && (
                      <CheckCircle2 className="w-5 h-5 text-amber-600 flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">{exercise.level}</Badge>
                    {exercise.federal_code_references?.length > 0 && (
                      <Badge variant="outline" className="text-xs bg-blue-50">
                        {exercise.federal_code_references.length} citations
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onClose(null)}>
            Cancel
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={!selectedExercise}
            className="bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white"
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Select Exercise
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}