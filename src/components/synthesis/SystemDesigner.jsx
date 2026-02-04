import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Boxes, Loader2, Edit2, Minimize2, Maximize2, DollarSign, AlertCircle, Lightbulb, CheckCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function SystemDesigner({ project, user }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [editingProposal, setEditingProposal] = useState(null);
  const [expandedView, setExpandedView] = useState({});
  const queryClient = useQueryClient();

  const generateProposalsMutation = useMutation({
    mutationFn: async () => {
      console.log('[SystemDesigner] Starting proposal generation...');
      
      const relationships = project.relationships || [];
      const patterns = project.patterns || [];
      const inputs = project.raw_inputs || [];
      
      if (relationships.length === 0) {
        throw new Error("Build relationships first to generate proposals");
      }

      if (inputs.length === 0) {
        throw new Error("No inputs available for proposal generation");
      }

      console.log('[SystemDesigner] Generating from', inputs.length, 'inputs,', relationships.length, 'relationships');

      const isBusiness = project.domain === 'Business';

      const prompt = `You are a systems design expert. Generate 3-5 distinct system designs based on the analyzed graph and patterns.

Domain: ${project.domain}
Facts:
${inputs.map((inp, i) => `[${i}] ${inp.content}`).join('\n')}

Relationships: ${relationships.length} edges
Detected Patterns: ${patterns.map(p => `${p.type} (impact: ${p.impact_score})`).join(', ')}

Generate 3-5 system design proposals. Each proposal must be a complete, implementable system design.

For each proposal include:
1. System Name (creative, descriptive)
2. Inputs → Process → Outputs (clear flow)
3. Key nodes (fact indices) and edges (relationship types)
4. Strengths (3-4 bullet points)
5. Weaknesses (2-3 bullet points)
6. Risks (2-3 bullet points)
7. Optimization suggestions (quick wins, 3-4 items)
8. Provenance: which facts and relationships led to this design
${isBusiness ? `9. Monetization options (3-4 revenue streams)
10. Profit model outline (revenue streams, cost centers, ROI heuristic as low/medium/high)` : ''}

Return as JSON:
{
  "proposals": [
    {
      "name": "...",
      "inputs": ["..."],
      "process": "...",
      "outputs": ["..."],
      "key_nodes": [0, 2, 5],
      "key_edges": [{"from": 0, "to": 2, "type": "enables"}],
      "strengths": ["..."],
      "weaknesses": ["..."],
      "risks": ["..."],
      "optimizations": ["..."],
      "provenance": {
        "facts": [0, 1, 2],
        "patterns": ["bottleneck", "leverage_point"],
        "reasoning": "..."
      },
      "monetization_options": ["..."],
      "profit_model": {
        "revenue_streams": ["..."],
        "cost_centers": ["..."],
        "roi_heuristic": "high"
      }
    }
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            proposals: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  inputs: { type: "array", items: { type: "string" } },
                  process: { type: "string" },
                  outputs: { type: "array", items: { type: "string" } },
                  key_nodes: { type: "array", items: { type: "number" } },
                  key_edges: { 
                    type: "array", 
                    items: { 
                      type: "object",
                      properties: {
                        from: { type: "number" },
                        to: { type: "number" },
                        type: { type: "string" }
                      }
                    }
                  },
                  strengths: { type: "array", items: { type: "string" } },
                  weaknesses: { type: "array", items: { type: "string" } },
                  risks: { type: "array", items: { type: "string" } },
                  optimizations: { type: "array", items: { type: "string" } },
                  provenance: {
                    type: "object",
                    properties: {
                      facts: { type: "array", items: { type: "number" } },
                      patterns: { type: "array", items: { type: "string" } },
                      reasoning: { type: "string" }
                    }
                  },
                  monetization_options: { type: "array", items: { type: "string" } },
                  profit_model: {
                    type: "object",
                    properties: {
                      revenue_streams: { type: "array", items: { type: "string" } },
                      cost_centers: { type: "array", items: { type: "string" } },
                      roi_heuristic: { type: "string" }
                    }
                  }
                }
              }
            }
          }
        }
      });

      console.log('[SystemDesigner] LLM response:', response);

      // VALIDATION
      if (!response || !response.proposals) {
        throw new Error('LLM returned invalid proposal response');
      }

      if (!Array.isArray(response.proposals)) {
        throw new Error('Proposals is not an array');
      }

      if (response.proposals.length === 0) {
        throw new Error('LLM returned no proposals');
      }

      console.log('[SystemDesigner] Generated', response.proposals.length, 'proposals');

      const updatedProject = await base44.entities.SystemsSynthesis.update(project.id, {
        proposals: response.proposals,
        proposal_metadata: {
          generated_at: new Date().toISOString(),
          count: response.proposals.length,
          domain: project.domain,
          generation_version: (project.proposal_metadata?.generation_version || 0) + 1
        }
      });

      console.log('[SystemDesigner] SUCCESS - Proposals saved');
      return updatedProject;
    },
    onSuccess: (updatedProject) => {
      console.log('[SystemDesigner] onSuccess');
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      setIsGenerating(false);
    },
    onError: (error) => {
      console.error('[SystemDesigner] ERROR:', error);
      alert(`Proposal Generation Failed: ${error.message || 'Unknown error'}`);
      setIsGenerating(false);
    }
  });

  const simplifyProposalMutation = useMutation({
    mutationFn: async (proposalIndex) => {
      const proposal = proposals[proposalIndex];
      
      const prompt = `Simplify this system design into a 3-component summary (core input, transformation, output).

System: ${proposal.name}
Full Design: ${JSON.stringify(proposal, null, 2)}

Return as JSON:
{
  "simplified": {
    "component_1": "Core Input: ...",
    "component_2": "Transformation: ...",
    "component_3": "Output: ..."
  }
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            simplified: {
              type: "object",
              properties: {
                component_1: { type: "string" },
                component_2: { type: "string" },
                component_3: { type: "string" }
              }
            }
          }
        }
      });

      const updatedProposals = [...proposals];
      updatedProposals[proposalIndex].simplified = response.simplified;

      return base44.entities.SystemsSynthesis.update(project.id, {
        proposals: updatedProposals
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
    }
  });

  const expandProposalMutation = useMutation({
    mutationFn: async (proposalIndex) => {
      const proposal = proposals[proposalIndex];
      
      const prompt = `Expand this system design into detailed implementation steps (10-20 concrete tasks).

System: ${proposal.name}
Full Design: ${JSON.stringify(proposal, null, 2)}

Create actionable tasks with priority (high/medium/low) and estimated effort (hours).

Return as JSON:
{
  "implementation_steps": [
    {
      "step_number": 1,
      "task": "...",
      "priority": "high",
      "effort_hours": 8,
      "dependencies": []
    }
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            implementation_steps: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  step_number: { type: "number" },
                  task: { type: "string" },
                  priority: { type: "string" },
                  effort_hours: { type: "number" },
                  dependencies: { type: "array", items: { type: "number" } }
                }
              }
            }
          }
        }
      });

      const updatedProposals = [...proposals];
      updatedProposals[proposalIndex].implementation_steps = response.implementation_steps;

      return base44.entities.SystemsSynthesis.update(project.id, {
        proposals: updatedProposals
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
    }
  });

  const updateProposalMutation = useMutation({
    mutationFn: async ({ proposalIndex, updates }) => {
      const updatedProposals = [...proposals];
      updatedProposals[proposalIndex] = {
        ...updatedProposals[proposalIndex],
        ...updates,
        edited: true,
        edited_by: user.email,
        edited_at: new Date().toISOString()
      };

      return base44.entities.SystemsSynthesis.update(project.id, {
        proposals: updatedProposals
      });
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(['systemsSynthesis', user.email], (oldData) => {
        if (!oldData) return oldData;
        return oldData.map(p => p.id === project.id ? updatedProject : p);
      });
      queryClient.setQueryData(['systemsSynthesis', user.email, project.id], updatedProject);
      setEditingProposal(null);
    }
  });

  const proposals = project.proposals || [];
  const inputs = project.raw_inputs || [];
  const isBusiness = project.domain === 'Business';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Boxes className="w-5 h-5" />
              System Proposal Generator
            </div>
            {project.proposal_metadata && (
              <Badge variant="outline">
                {project.proposal_metadata.count} proposals
              </Badge>
            )}
          </CardTitle>
          <p className="text-sm text-slate-600">
            Auto-generate complete system designs from your analysis
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => {
              setIsGenerating(true);
              generateProposalsMutation.mutate();
            }}
            disabled={isGenerating || (project.relationships || []).length === 0}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 h-12 text-base font-semibold"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating Proposals... (30-90 seconds)
              </>
            ) : (
              <>
                <Boxes className="w-4 h-4 mr-2" />
                {proposals.length > 0 ? 'Regenerate System Proposals' : 'Generate System Proposals'}
              </>
            )}
          </Button>

          {(project.relationships || []).length === 0 && (
            <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded">
              Build relationships and detect patterns first
            </p>
          )}
        </CardContent>
      </Card>

      {proposals.length > 0 && (
        <div className="space-y-4">
          {proposals.map((proposal, index) => (
            <Card key={index} className="border-2">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {proposal.name}
                      {proposal.edited && (
                        <Badge variant="outline" className="text-xs">Edited</Badge>
                      )}
                    </CardTitle>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingProposal(editingProposal === index ? null : index)}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <Tabs defaultValue="overview">
                  <TabsList className="grid grid-cols-4 mb-4">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="analysis">Analysis</TabsTrigger>
                    <TabsTrigger value="implementation">Implementation</TabsTrigger>
                    <TabsTrigger value="provenance">Provenance</TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="space-y-4">
                    {/* I/P/O Diagram */}
                    <div className="p-4 bg-slate-50 rounded-lg border-2">
                      <h4 className="font-semibold mb-3 text-slate-900">System Flow</h4>
                      <div className="space-y-3">
                        <div>
                          <Badge className="bg-green-100 text-green-700 mb-2">Inputs</Badge>
                          <ul className="list-disc list-inside space-y-1 ml-2">
                            {proposal.inputs?.map((inp, i) => (
                              <li key={i} className="text-sm text-slate-700">{inp}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="text-center text-2xl text-slate-400">↓</div>
                        <div>
                          <Badge className="bg-blue-100 text-blue-700 mb-2">Process</Badge>
                          <p className="text-sm text-slate-700 ml-2">{proposal.process}</p>
                        </div>
                        <div className="text-center text-2xl text-slate-400">↓</div>
                        <div>
                          <Badge className="bg-purple-100 text-purple-700 mb-2">Outputs</Badge>
                          <ul className="list-disc list-inside space-y-1 ml-2">
                            {proposal.outputs?.map((out, i) => (
                              <li key={i} className="text-sm text-slate-700">{out}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Key Components */}
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <p className="text-sm font-semibold text-blue-900 mb-2">Key Nodes</p>
                        <div className="flex flex-wrap gap-1">
                          {proposal.key_nodes?.map(nodeIdx => (
                            <Badge key={nodeIdx} variant="outline" className="text-xs">
                              [{nodeIdx}]
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="p-3 bg-purple-50 rounded-lg">
                        <p className="text-sm font-semibold text-purple-900 mb-2">Key Edges</p>
                        <div className="text-xs space-y-1">
                          {proposal.key_edges?.slice(0, 3).map((edge, i) => (
                            <div key={i} className="text-purple-700">
                              [{edge.from}] →{edge.type}→ [{edge.to}]
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="analysis" className="space-y-4">
                    <div className="grid md:grid-cols-3 gap-4">
                      {/* Strengths */}
                      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center gap-2 mb-3">
                          <CheckCircle className="w-5 h-5 text-green-600" />
                          <h4 className="font-semibold text-green-900">Strengths</h4>
                        </div>
                        <ul className="space-y-2">
                          {proposal.strengths?.map((str, i) => (
                            <li key={i} className="text-sm text-green-800 flex items-start gap-2">
                              <span>•</span>
                              <span>{str}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Weaknesses */}
                      <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                        <div className="flex items-center gap-2 mb-3">
                          <AlertCircle className="w-5 h-5 text-yellow-600" />
                          <h4 className="font-semibold text-yellow-900">Weaknesses</h4>
                        </div>
                        <ul className="space-y-2">
                          {proposal.weaknesses?.map((weak, i) => (
                            <li key={i} className="text-sm text-yellow-800 flex items-start gap-2">
                              <span>•</span>
                              <span>{weak}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Risks */}
                      <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <div className="flex items-center gap-2 mb-3">
                          <XCircle className="w-5 h-5 text-red-600" />
                          <h4 className="font-semibold text-red-900">Risks</h4>
                        </div>
                        <ul className="space-y-2">
                          {proposal.risks?.map((risk, i) => (
                            <li key={i} className="text-sm text-red-800 flex items-start gap-2">
                              <span>•</span>
                              <span>{risk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Optimizations */}
                    <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-200">
                      <div className="flex items-center gap-2 mb-3">
                        <Lightbulb className="w-5 h-5 text-indigo-600" />
                        <h4 className="font-semibold text-indigo-900">Quick Win Optimizations</h4>
                      </div>
                      <ul className="space-y-2">
                        {proposal.optimizations?.map((opt, i) => (
                          <li key={i} className="text-sm text-indigo-800 flex items-start gap-2">
                            <span className="font-bold">{i + 1}.</span>
                            <span>{opt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Business: Monetization */}
                    {isBusiness && proposal.profit_model && (
                      <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border-2 border-green-300">
                        <div className="flex items-center gap-2 mb-3">
                          <DollarSign className="w-5 h-5 text-green-700" />
                          <h4 className="font-bold text-green-900">Profit Model</h4>
                          <Badge className="bg-green-600 text-white ml-auto">
                            ROI: {proposal.profit_model.roi_heuristic}
                          </Badge>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4 mb-3">
                          <div>
                            <p className="text-sm font-semibold text-green-800 mb-2">Revenue Streams</p>
                            <ul className="space-y-1">
                              {proposal.profit_model.revenue_streams?.map((stream, i) => (
                                <li key={i} className="text-sm text-green-700">• {stream}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-green-800 mb-2">Cost Centers</p>
                            <ul className="space-y-1">
                              {proposal.profit_model.cost_centers?.map((cost, i) => (
                                <li key={i} className="text-sm text-green-700">• {cost}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        {proposal.monetization_options && (
                          <div>
                            <p className="text-sm font-semibold text-green-800 mb-2">Monetization Options</p>
                            <div className="flex flex-wrap gap-2">
                              {proposal.monetization_options.map((opt, i) => (
                                <Badge key={i} className="bg-green-600 text-white">{opt}</Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="implementation" className="space-y-4">
                    <div className="flex gap-2 mb-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => simplifyProposalMutation.mutate(index)}
                        disabled={simplifyProposalMutation.isPending}
                      >
                        <Minimize2 className="w-4 h-4 mr-2" />
                        Simplify (3 Components)
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => expandProposalMutation.mutate(index)}
                        disabled={expandProposalMutation.isPending}
                      >
                        <Maximize2 className="w-4 h-4 mr-2" />
                        Expand (Detailed Steps)
                      </Button>
                    </div>

                    {proposal.simplified && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 bg-blue-50 rounded-lg border border-blue-200"
                      >
                        <h4 className="font-semibold text-blue-900 mb-3">3-Component Summary</h4>
                        <div className="space-y-2">
                          <div className="p-2 bg-white rounded">
                            <p className="text-sm font-medium text-blue-900">{proposal.simplified.component_1}</p>
                          </div>
                          <div className="p-2 bg-white rounded">
                            <p className="text-sm font-medium text-blue-900">{proposal.simplified.component_2}</p>
                          </div>
                          <div className="p-2 bg-white rounded">
                            <p className="text-sm font-medium text-blue-900">{proposal.simplified.component_3}</p>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {proposal.implementation_steps && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-2"
                      >
                        <h4 className="font-semibold text-slate-900">Implementation Steps</h4>
                        {proposal.implementation_steps.map((step, i) => (
                          <div key={i} className="p-3 bg-white rounded-lg border">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <Badge className="text-xs">Step {step.step_number}</Badge>
                                  <Badge 
                                    className={
                                      step.priority === 'high' ? 'bg-red-100 text-red-700' :
                                      step.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                      'bg-green-100 text-green-700'
                                    }
                                  >
                                    {step.priority}
                                  </Badge>
                                  <span className="text-xs text-slate-500">{step.effort_hours}h</span>
                                </div>
                                <p className="text-sm text-slate-700">{step.task}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </TabsContent>

                  <TabsContent value="provenance" className="space-y-4">
                    <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                      <h4 className="font-semibold text-purple-900 mb-3">Explain Connections</h4>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-medium text-purple-800 mb-2">Source Facts:</p>
                          <div className="flex flex-wrap gap-2">
                            {proposal.provenance?.facts?.map(factIdx => (
                              <Badge key={factIdx} variant="outline" className="text-xs">
                                [{factIdx}] {inputs[factIdx]?.content?.substring(0, 30)}...
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-purple-800 mb-2">Influencing Patterns:</p>
                          <div className="flex flex-wrap gap-2">
                            {proposal.provenance?.patterns?.map((pattern, i) => (
                              <Badge key={i} className="bg-purple-600 text-white">
                                {pattern}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div className="p-3 bg-white rounded">
                          <p className="text-sm text-purple-800">
                            <strong>Reasoning:</strong> {proposal.provenance?.reasoning}
                          </p>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}