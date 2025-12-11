import React, { useState } from "react";
import { useSelection } from "../VisualizationSuite";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";

export default function DependencyChainViewer({ project }) {
  const { selectedNodes } = useSelection();
  const [selectedNode, setSelectedNode] = useState(null);
  
  const inputs = project.raw_inputs || [];
  const relationships = project.relationships || [];

  const nodeToAnalyze = selectedNode !== null ? selectedNode : (selectedNodes[0] ?? 0);

  const getDependencyChain = (nodeIdx, visited = new Set(), depth = 0) => {
    if (depth > 5 || visited.has(nodeIdx)) return [];
    visited.add(nodeIdx);

    const incoming = relationships.filter(r => r.to_index === nodeIdx);
    const chain = [{ node: nodeIdx, depth, relationships: incoming }];

    incoming.forEach(rel => {
      chain.push(...getDependencyChain(rel.from_index, visited, depth + 1));
    });

    return chain;
  };

  const chain = getDependencyChain(nodeToAnalyze);
  const sortedChain = chain.sort((a, b) => a.depth - b.depth);

  return (
    <div className="space-y-4">
      <Select value={nodeToAnalyze.toString()} onValueChange={(v) => setSelectedNode(parseInt(v))}>
        <SelectTrigger>
          <SelectValue placeholder="Select node" />
        </SelectTrigger>
        <SelectContent>
          {inputs.map((inp, i) => (
            <SelectItem key={i} value={i.toString()}>
              [{i}] {inp.content?.substring(0, 40)}...
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="space-y-3">
        {sortedChain.map((item, i) => (
          <Card key={i} className="p-4" style={{ marginLeft: `${item.depth * 20}px` }}>
            <div className="flex items-start gap-3">
              <Badge className="mt-1">Depth {item.depth}</Badge>
              <div className="flex-1">
                <p className="text-sm font-semibold mb-1">
                  [{item.node}] {inputs[item.node]?.content}
                </p>
                {item.relationships.length > 0 && (
                  <div className="text-xs text-slate-600 space-y-1">
                    {item.relationships.map((rel, ri) => (
                      <div key={ri} className="flex items-center gap-2">
                        <ArrowRight className="w-3 h-3" />
                        <span>{rel.type} from [{rel.from_index}]</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}