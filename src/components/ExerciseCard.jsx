import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, Edit } from "lucide-react";
import { motion } from "framer-motion";

const levelColors = {
  beginner: "bg-green-100 text-green-700 border-green-200",
  intermediate: "bg-blue-100 text-blue-700 border-blue-200",
  advanced: "bg-purple-100 text-purple-700 border-purple-200",
  expert: "bg-orange-100 text-orange-700 border-orange-200"
};

export default function ExerciseCard({ exercise, progress, onClick, onEdit, delay = 0 }) {
  const isCompleted = progress && progress.completed;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      <Card 
        className="cursor-pointer hover:shadow-xl transition-all duration-300 border-2 hover:border-purple-300 bg-white/80 backdrop-blur-sm"
        onClick={onClick}
      >
        <CardHeader>
          <div className="flex items-start justify-between mb-2">
            <Badge className={`${levelColors[exercise.level]} border`}>
              {exercise.level}
            </Badge>
            <div className="flex items-center gap-2">
              {isCompleted ? (
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              ) : (
                <Circle className="w-5 h-5 text-slate-300" />
              )}
              {onEdit && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onEdit(exercise);
                  }}
                  className="h-7 px-2 text-xs border-slate-300 text-slate-500 hover:bg-slate-100"
                >
                  <Edit className="w-3 h-3 mr-1" />
                  Edit
                </Button>
              )}
            </div>
          </div>
          <CardTitle className="text-lg">{exercise.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600 line-clamp-3">
            {exercise.content.substring(0, 150)}...
          </p>
          {isCompleted && progress.score && (
            <div className="mt-4 flex items-center gap-2">
              <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 ${
                    progress.score >= 80 ? 'bg-green-500' :
                    progress.score >= 60 ? 'bg-blue-500' :
                    progress.score >= 40 ? 'bg-orange-500' :
                    'bg-red-500'
                  }`}
                  style={{ width: `${progress.score}%` }}
                />
              </div>
              <span className="text-sm font-semibold">{progress.score}%</span>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}