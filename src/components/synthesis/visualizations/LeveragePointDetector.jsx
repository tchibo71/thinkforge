import React from "react";
import { useSelection } from "../VisualizationSuite";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, TrendingUp } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function LeveragePointDetector({ project }) {
  const { selectedNodes, setSelectedNodes } = useSelection();
  const inputs = project.raw_inputs || [];
  const relationships = project.relationships || [];
  const patterns = project.patterns || [];

  const leveragePatterns = patterns.filter(p => p.type === 'leverage_point');

  // Calculate leverage score for each node
  const nodeLeverage = inputs.map((inp, i) => {
    const outgoing = relationships.filter(r => r.from_index === i);
    const cascadeDepth = getCascadeDepth(i, relationships, 0);
    const score = (outgoing.length * 0.4 + cascadeDepth * 0.6) / 10;
    return { node: i, score: Math.min(score, 1), outgoing: outgoing.length, depth: cascadeDepth };
  });

  const sortedByLeverage = nodeLeverage.sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        {sortedByLeverage.slice(0, 10).map((item, i) => {
          const isSelected = selectedNodes.includes(item.node);
          const pattern = leveragePatterns.find(p => p.affected_nodes.includes(item.node));

          return (
            <Card
              key={i}
              className={`p-4 cursor-pointer transition-all ${isSelected ? 'border-2 border-green-500 bg-green-50' : 'hover:bg-slate-50'}`}
              onClick={() => setSelectedNodes(prev => 
                prev.includes(item.node) ? prev.filter(n => n !== item.node) : [...prev, item.node]
              )}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-green-600" />
                  <Badge variant="outline">Node {item.node}</Badge>
                </div>
                <Badge className="bg-green-600 text-white">
                  {(item.score * 100).toFixed(0)}% leverage
                </Badge>
              </div>
              <p className="text-sm text-slate-700 mb-3">{inputs[item.node]?.content}</p>
              <Progress value={item.score * 100} className="h-2 mb-2" />
              <div className="flex gap-3 text-xs text-slate-600">
                <span>{item.outgoing} outgoing edges</span>
                <span>Cascade depth: {item.depth}</span>
              </div>
              {pattern && (
                <div className="mt-3 p-2 bg-blue-50 rounded text-xs text-blue-900">
                  <strong>Rationale:</strong> {pattern.why_matters?.substring(0, 100)}...
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function getCascadeDepth(nodeIdx, relationships, depth, visited = new Set()) {
  if (depth > 5 || visited.has(nodeIdx)) return depth;
  visited.add(nodeIdx);

  const outgoing = relationships.filter(r => r.from_index === nodeIdx);
  if (outgoing.length === 0) return depth;

  return Math.max(...outgoing.map(r => getCascadeDepth(r.to_index, relationships, depth + 1, visited)));
}