import React, { useState } from "react";
import { useSelection } from "../VisualizationSuite";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ArrowUpDown } from "lucide-react";

export default function LogicTable({ project }) {
  const { selectedNodes, setSelectedNodes } = useSelection();
  const [sortBy, setSortBy] = useState('index');
  const [filterText, setFilterText] = useState('');

  const inputs = project.raw_inputs || [];
  const relationships = project.relationships || [];

  const getRelationshipSummary = (factIdx) => {
    const incoming = relationships.filter(r => r.to_index === factIdx).length;
    const outgoing = relationships.filter(r => r.from_index === factIdx).length;
    return `${incoming} in / ${outgoing} out`;
  };

  const filteredInputs = inputs
    .map((inp, i) => ({ ...inp, index: i }))
    .filter(inp => inp.content?.toLowerCase().includes(filterText.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'index') return a.index - b.index;
      if (sortBy === 'content') return a.content?.localeCompare(b.content);
      return 0;
    });

  return (
    <div className="space-y-4">
      <Input
        placeholder="Filter facts..."
        value={filterText}
        onChange={(e) => setFilterText(e.target.value)}
      />
      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th className="p-2 text-left cursor-pointer" onClick={() => setSortBy('index')}>
                <div className="flex items-center gap-2">
                  Index <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="p-2 text-left cursor-pointer" onClick={() => setSortBy('content')}>
                <div className="flex items-center gap-2">
                  Fact <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>
              <th className="p-2 text-left">Bucket</th>
              <th className="p-2 text-left">Relationships</th>
            </tr>
          </thead>
          <tbody>
            {filteredInputs.map((inp) => {
              const isSelected = selectedNodes.includes(inp.index);
              return (
                <tr
                  key={inp.index}
                  className={`border-t hover:bg-slate-50 cursor-pointer ${isSelected ? 'bg-blue-50' : ''}`}
                  onClick={() => setSelectedNodes(prev => 
                    prev.includes(inp.index) ? prev.filter(n => n !== inp.index) : [...prev, inp.index]
                  )}
                >
                  <td className="p-2">
                    <Badge variant="outline">{inp.index}</Badge>
                  </td>
                  <td className="p-2">{inp.content}</td>
                  <td className="p-2">
                    {inp.classification?.primary_bucket && (
                      <Badge className="text-xs">{inp.classification.primary_bucket}</Badge>
                    )}
                  </td>
                  <td className="p-2 text-slate-600">{getRelationshipSummary(inp.index)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}