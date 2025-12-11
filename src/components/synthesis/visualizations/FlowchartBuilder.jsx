import React, { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, Square, Circle, Diamond } from "lucide-react";

export default function FlowchartBuilder({ project }) {
  const [selectedProposal, setSelectedProposal] = useState(0);
  const proposals = project.proposals || [];

  if (proposals.length === 0) {
    return <p className="text-center text-slate-500 py-8">Generate system proposals first</p>;
  }

  const proposal = proposals[selectedProposal];

  return (
    <div className="space-y-4">
      <Select value={selectedProposal.toString()} onValueChange={(v) => setSelectedProposal(parseInt(v))}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {proposals.map((p, i) => (
            <SelectItem key={i} value={i.toString()}>{p.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="p-6 bg-slate-50 rounded-lg border-2">
        <div className="space-y-6 max-w-2xl mx-auto">
          {/* Inputs */}
          <div className="space-y-2">
            <Badge className="bg-green-600 text-white mb-2">Inputs</Badge>
            {proposal.inputs?.map((inp, i) => (
              <Card key={i} className="p-3 flex items-center gap-3">
                <Square className="w-8 h-8 text-green-600" />
                <span className="text-sm">{inp}</span>
              </Card>
            ))}
          </div>

          <div className="flex justify-center">
            <ArrowDown className="w-8 h-8 text-slate-400" />
          </div>

          {/* Process */}
          <div>
            <Badge className="bg-blue-600 text-white mb-2">Process</Badge>
            <Card className="p-4 flex items-center gap-3">
              <Diamond className="w-10 h-10 text-blue-600" />
              <span className="text-sm">{proposal.process}</span>
            </Card>
          </div>

          <div className="flex justify-center">
            <ArrowDown className="w-8 h-8 text-slate-400" />
          </div>

          {/* Outputs */}
          <div className="space-y-2">
            <Badge className="bg-purple-600 text-white mb-2">Outputs</Badge>
            {proposal.outputs?.map((out, i) => (
              <Card key={i} className="p-3 flex items-center gap-3">
                <Circle className="w-8 h-8 text-purple-600" />
                <span className="text-sm">{out}</span>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}