import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function PatternSurfacer({ project }) {
  const patterns = project.patterns || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          Pattern Surfacer
        </CardTitle>
        <p className="text-sm text-slate-600">
          Detected patterns and recurring themes
        </p>
      </CardHeader>
      <CardContent>
        {patterns.length > 0 ? (
          <div className="space-y-4">
            {patterns.map((pattern, index) => (
              <div key={index} className="p-4 bg-slate-50 rounded-lg border">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-slate-900">{pattern.pattern_type}</h3>
                  <Badge>Significance: {Math.round(pattern.significance * 100)}%</Badge>
                </div>
                <p className="text-sm text-slate-700 mb-3">{pattern.description}</p>
                <div className="flex flex-wrap gap-2">
                  {pattern.elements.map((el, i) => (
                    <Badge key={i} variant="outline">{el}</Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-slate-500 py-8">
            Build relationships first to detect patterns
          </p>
        )}
      </CardContent>
    </Card>
  );
}