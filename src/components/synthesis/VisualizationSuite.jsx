import React, { useState, createContext, useContext } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, Save, Download } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import NodeLinkGraph from "./visualizations/NodeLinkGraph";
import LogicTable from "./visualizations/LogicTable";
import FlowchartBuilder from "./visualizations/FlowchartBuilder";
import DependencyChainViewer from "./visualizations/DependencyChainViewer";
import StrengthsWeaknessesDashboard from "./visualizations/StrengthsWeaknessesDashboard";
import LeveragePointDetector from "./visualizations/LeveragePointDetector";
import ProfitModelBuilder from "./visualizations/ProfitModelBuilder";
import HeatmapView from "./visualizations/HeatmapView";
import TimelineView from "./visualizations/TimelineView";

// Selection context for cross-view synchronization
const SelectionContext = createContext();

export const useSelection = () => useContext(SelectionContext);

export default function VisualizationSuite({ project, user }) {
  const [selectedNodes, setSelectedNodes] = useState([]);
  const [activeView, setActiveView] = useState("graph");
  const queryClient = useQueryClient();

  const saveSnapshotMutation = useMutation({
    mutationFn: async () => {
      const snapshot = {
        view: activeView,
        selected_nodes: selectedNodes,
        timestamp: new Date().toISOString(),
        created_by: user.email
      };

      return base44.entities.SystemsSynthesis.update(project.id, {
        view_snapshots: [
          ...(project.view_snapshots || []),
          snapshot
        ]
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const isBusiness = project.domain === 'Business';
  const inputs = project.raw_inputs || [];
  const relationships = project.relationships || [];

  return (
    <SelectionContext.Provider value={{ selectedNodes, setSelectedNodes }}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Visualization Suite
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => saveSnapshotMutation.mutate()}
                disabled={saveSnapshotMutation.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                Save Snapshot
              </Button>
            </div>
          </CardTitle>
          <p className="text-sm text-slate-600">
            Interactive visualizations with cross-view synchronization
          </p>
        </CardHeader>
        <CardContent>
          <Tabs value={activeView} onValueChange={setActiveView}>
            <TabsList className="flex flex-wrap gap-2 h-auto mb-4">
              <TabsTrigger value="graph">Graph</TabsTrigger>
              <TabsTrigger value="table">Table</TabsTrigger>
              <TabsTrigger value="flowchart">Flowchart</TabsTrigger>
              <TabsTrigger value="dependencies">Dependencies</TabsTrigger>
              <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
              <TabsTrigger value="leverage">Leverage</TabsTrigger>
              <TabsTrigger value="heatmap">Heatmap</TabsTrigger>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              {isBusiness && <TabsTrigger value="profit">Profit</TabsTrigger>}
            </TabsList>

            <TabsContent value="graph">
              <NodeLinkGraph project={project} />
            </TabsContent>

            <TabsContent value="table">
              <LogicTable project={project} />
            </TabsContent>

            <TabsContent value="flowchart">
              <FlowchartBuilder project={project} />
            </TabsContent>

            <TabsContent value="dependencies">
              <DependencyChainViewer project={project} />
            </TabsContent>

            <TabsContent value="dashboard">
              <StrengthsWeaknessesDashboard project={project} />
            </TabsContent>

            <TabsContent value="leverage">
              <LeveragePointDetector project={project} />
            </TabsContent>

            <TabsContent value="heatmap">
              <HeatmapView project={project} />
            </TabsContent>

            <TabsContent value="timeline">
              <TimelineView project={project} />
            </TabsContent>

            {isBusiness && (
              <TabsContent value="profit">
                <ProfitModelBuilder project={project} user={user} />
              </TabsContent>
            )}
          </Tabs>

          {selectedNodes.length > 0 && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-900">
                <strong>Selected:</strong> {selectedNodes.length} node(s) - [{selectedNodes.join(', ')}]
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </SelectionContext.Provider>
  );
}