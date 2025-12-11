import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock } from "lucide-react";

export default function TimelineView({ project }) {
  const inputs = project.raw_inputs || [];
  const sortedInputs = [...inputs].sort((a, b) => 
    new Date(a.timestamp) - new Date(b.timestamp)
  );

  const groupByDate = sortedInputs.reduce((acc, input) => {
    const date = new Date(input.timestamp).toLocaleDateString();
    if (!acc[date]) acc[date] = [];
    acc[date].push(input);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {Object.entries(groupByDate).map(([date, items], i) => (
        <div key={i} className="relative pl-8 border-l-2 border-indigo-200">
          <div className="absolute -left-3 top-0 w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center">
            <Clock className="w-3 h-3 text-white" />
          </div>
          <Card className="mb-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-indigo-900">{date}</CardTitle>
              <Badge variant="outline">{items.length} inputs</Badge>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {items.map((input, j) => {
                  const idx = inputs.indexOf(input);
                  return (
                    <div key={j} className="p-3 bg-slate-50 rounded text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="text-xs">[{idx}]</Badge>
                        <Badge className="text-xs">{input.type}</Badge>
                        {input.source && (
                          <span className="text-xs text-slate-500">{input.source}</span>
                        )}
                      </div>
                      <p className="text-slate-700">{input.content}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}