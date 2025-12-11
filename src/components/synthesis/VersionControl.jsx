import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GitBranch, Clock, GitCompare, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";

export default function VersionControl({ project, user }) {
  const [compareVersions, setCompareVersions] = useState({ v1: null, v2: null });
  const queryClient = useQueryClient();

  const { data: versions = [] } = useQuery({
    queryKey: ['synthesisVersions', project.id],
    queryFn: () => base44.entities.SynthesisVersion.filter({ project_id: project.id }, '-version_number'),
    initialData: []
  });

  const createSnapshotMutation = useMutation({
    mutationFn: async () => {
      return base44.entities.SynthesisVersion.create({
        project_id: project.id,
        version_number: versions.length + 1,
        snapshot_data: {
          inputs: project.raw_inputs,
          relationships: project.relationships,
          patterns: project.patterns,
          proposals: project.proposals
        },
        change_log: [{
          action: 'manual_snapshot',
          description: 'Manual snapshot created',
          user_email: user.email
        }],
        created_by: user.email
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['synthesisVersions'] });
    }
  });

  const restoreVersionMutation = useMutation({
    mutationFn: async (versionId) => {
      const version = versions.find(v => v.id === versionId);
      if (!version) throw new Error("Version not found");

      return base44.entities.SystemsSynthesis.update(project.id, {
        raw_inputs: version.snapshot_data.inputs,
        relationships: version.snapshot_data.relationships,
        patterns: version.snapshot_data.patterns,
        proposals: version.snapshot_data.proposals
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const getDiff = () => {
    if (!compareVersions.v1 || !compareVersions.v2) return null;

    const v1 = versions.find(v => v.id === compareVersions.v1);
    const v2 = versions.find(v => v.id === compareVersions.v2);

    if (!v1 || !v2) return null;

    const inputsDiff = {
      added: v2.snapshot_data.inputs.length - v1.snapshot_data.inputs.length,
      modified: 0
    };

    const relDiff = {
      added: v2.snapshot_data.relationships.length - v1.snapshot_data.relationships.length
    };

    return { v1, v2, inputsDiff, relDiff };
  };

  const diff = getDiff();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5" />
            Version Control
          </div>
          <Button
            size="sm"
            onClick={() => createSnapshotMutation.mutate()}
            disabled={createSnapshotMutation.isPending}
          >
            <Clock className="w-4 h-4 mr-2" />
            Create Snapshot
          </Button>
        </CardTitle>
        <p className="text-sm text-slate-600">
          Version history with side-by-side comparison
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="history">
          <TabsList className="grid grid-cols-2 mb-4">
            <TabsTrigger value="history">
              History ({versions.length})
            </TabsTrigger>
            <TabsTrigger value="compare">Compare</TabsTrigger>
          </TabsList>

          <TabsContent value="history" className="space-y-3 max-h-[500px] overflow-y-auto">
            {versions.map((version, index) => (
              <motion.div
                key={version.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="p-4 bg-slate-50 rounded-lg border"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge>v{version.version_number}</Badge>
                      <p className="text-sm font-semibold">Snapshot</p>
                    </div>
                    <p className="text-xs text-slate-600">
                      By {version.created_by} • {new Date(version.created_date).toLocaleString()}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => restoreVersionMutation.mutate(version.id)}
                    disabled={restoreVersionMutation.isPending}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Restore
                  </Button>
                </div>
                <div className="space-y-1 text-xs text-slate-600">
                  {version.change_log?.map((change, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{change.action}</Badge>
                      <span>{change.description}</span>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-2 mt-3 text-xs">
                  <div className="p-2 bg-white rounded">
                    <p className="text-slate-500">Inputs</p>
                    <p className="font-semibold">{version.snapshot_data.inputs?.length || 0}</p>
                  </div>
                  <div className="p-2 bg-white rounded">
                    <p className="text-slate-500">Edges</p>
                    <p className="font-semibold">{version.snapshot_data.relationships?.length || 0}</p>
                  </div>
                  <div className="p-2 bg-white rounded">
                    <p className="text-slate-500">Patterns</p>
                    <p className="font-semibold">{version.snapshot_data.patterns?.length || 0}</p>
                  </div>
                  <div className="p-2 bg-white rounded">
                    <p className="text-slate-500">Proposals</p>
                    <p className="font-semibold">{version.snapshot_data.proposals?.length || 0}</p>
                  </div>
                </div>
              </motion.div>
            ))}
            {versions.length === 0 && (
              <p className="text-center text-slate-500 py-8">No version history yet</p>
            )}
          </TabsContent>

          <TabsContent value="compare" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Version 1</label>
                <Select value={compareVersions.v1 || ""} onValueChange={(v) => setCompareVersions(prev => ({ ...prev, v1: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select version" />
                  </SelectTrigger>
                  <SelectContent>
                    {versions.map(v => (
                      <SelectItem key={v.id} value={v.id}>v{v.version_number}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Version 2</label>
                <Select value={compareVersions.v2 || ""} onValueChange={(v) => setCompareVersions(prev => ({ ...prev, v2: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select version" />
                  </SelectTrigger>
                  <SelectContent>
                    {versions.map(v => (
                      <SelectItem key={v.id} value={v.id}>v{v.version_number}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {diff && (
              <div className="grid md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="bg-slate-100">
                    <CardTitle className="text-sm">
                      v{diff.v1.version_number}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Inputs:</span>
                      <span className="font-semibold">{diff.v1.snapshot_data.inputs?.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Relationships:</span>
                      <span className="font-semibold">{diff.v1.snapshot_data.relationships?.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Patterns:</span>
                      <span className="font-semibold">{diff.v1.snapshot_data.patterns?.length}</span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="bg-blue-100">
                    <CardTitle className="text-sm">
                      v{diff.v2.version_number}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Inputs:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{diff.v2.snapshot_data.inputs?.length}</span>
                        {diff.inputsDiff.added !== 0 && (
                          <Badge className={diff.inputsDiff.added > 0 ? "bg-green-600" : "bg-red-600"}>
                            {diff.inputsDiff.added > 0 ? '+' : ''}{diff.inputsDiff.added}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Relationships:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{diff.v2.snapshot_data.relationships?.length}</span>
                        {diff.relDiff.added !== 0 && (
                          <Badge className={diff.relDiff.added > 0 ? "bg-green-600" : "bg-red-600"}>
                            {diff.relDiff.added > 0 ? '+' : ''}{diff.relDiff.added}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Patterns:</span>
                      <span className="font-semibold">{diff.v2.snapshot_data.patterns?.length}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}