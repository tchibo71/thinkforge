import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function HeatmapView({ project }) {
  const inputs = project.raw_inputs || [];
  const relationships = project.relationships || [];

  // Create adjacency matrix
  const matrix = Array(inputs.length).fill(0).map(() => Array(inputs.length).fill(0));
  
  relationships.forEach(rel => {
    matrix[rel.from_index][rel.to_index] = rel.confidence;
  });

  const getColor = (value) => {
    if (value === 0) return 'bg-slate-100';
    if (value < 0.3) return 'bg-blue-200';
    if (value < 0.6) return 'bg-blue-400';
    if (value < 0.8) return 'bg-blue-600';
    return 'bg-blue-800';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Relationship Heatmap</CardTitle>
        <p className="text-sm text-slate-600">Connection strength matrix</p>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="inline-block min-w-full">
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(inputs.length, 20)}, 40px)` }}>
              {matrix.slice(0, 20).map((row, i) => (
                row.slice(0, 20).map((cell, j) => (
                  <div
                    key={`${i}-${j}`}
                    className={`w-10 h-10 flex items-center justify-center text-xs font-bold ${getColor(cell)} ${cell > 0 ? 'text-white' : 'text-slate-400'} rounded cursor-pointer hover:scale-110 transition-transform`}
                    title={`[${i}] → [${j}]: ${cell.toFixed(2)}`}
                  >
                    {cell > 0 ? cell.toFixed(1) : ''}
                  </div>
                ))
              ))}
            </div>
          </div>
        </div>
        <div className="flex gap-4 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-slate-100 rounded"></div>
            <span>No connection</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-400 rounded"></div>
            <span>Weak (0.3-0.6)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-800 rounded"></div>
            <span>Strong (0.8+)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}