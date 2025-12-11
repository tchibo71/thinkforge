import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Layers, Calendar, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

const domainColors = {
  business: "from-blue-500 to-cyan-600",
  technology: "from-purple-500 to-indigo-600",
  healthcare: "from-green-500 to-emerald-600",
  education: "from-amber-500 to-orange-600",
  finance: "from-emerald-600 to-teal-700",
  manufacturing: "from-slate-600 to-gray-700",
  logistics: "from-orange-500 to-red-600",
  research: "from-pink-500 to-rose-600"
};

export default function SynthesisProjectCard({ project, onClick, onDelete, delay = 0 }) {
  const handleDelete = (e) => {
    e.stopPropagation();
    if (window.confirm(`Delete "${project.title}"? This cannot be undone.`)) {
      onDelete(project.id);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      <Card 
        className="cursor-pointer hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-sm border-2 hover:border-indigo-300"
        onClick={onClick}
      >
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className={`w-12 h-12 bg-gradient-to-br ${domainColors[project.domain]} rounded-lg flex items-center justify-center mb-3`}>
              <Layers className="w-6 h-6 text-white" />
            </div>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={handleDelete}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
          <CardTitle className="text-lg">{project.title}</CardTitle>
          <div className="flex gap-2 mt-2">
            <Badge className={
              project.difficulty === 'beginner' ? 'bg-green-100 text-green-700' :
              project.difficulty === 'intermediate' ? 'bg-blue-100 text-blue-700' :
              project.difficulty === 'advanced' ? 'bg-purple-100 text-purple-700' :
              'bg-orange-100 text-orange-700'
            }>
              {project.difficulty}
            </Badge>
            <Badge variant="outline" className="capitalize">
              {project.domain}
            </Badge>
            <Badge variant="outline" className={
              project.status === 'draft' ? 'bg-gray-100' :
              project.status === 'in_progress' ? 'bg-blue-50' :
              'bg-green-50'
            }>
              {project.status.replace('_', ' ')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>{format(new Date(project.created_date), 'MMM d, yyyy')}</span>
            </div>
            {project.raw_inputs && (
              <p>{project.raw_inputs.length} inputs ingested</p>
            )}
            {project.auto_categories && (
              <p>{project.auto_categories.length} categories identified</p>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}