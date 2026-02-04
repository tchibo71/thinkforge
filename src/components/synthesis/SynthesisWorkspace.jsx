import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ArrowLeft, HelpCircle, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

import InputIngestion from "./InputIngestion";
import DataGeneration from "./DataGeneration";
import AutoCategorization from "./AutoCategorization";
import RelationshipBuilder from "./RelationshipBuilder";
import PatternSurfacer from "./PatternSurfacer";
import SystemDesigner from "./SystemDesigner";
import OptimizationEngine from "./OptimizationEngine";
import VisualizationSuite from "./VisualizationSuite";
import EditInterface from "./EditInterface";
import ExportInterface from "./ExportInterface";
import TutorialMode from "./TutorialMode";
import AIAnalyst from "./AIAnalyst";

export default function SynthesisWorkspace({ project: initialProject, onBack, user }) {
  const [showTutorial, setShowTutorial] = useState(false);

  const { data: project, isLoading } = useQuery({
    queryKey: ['systemsSynthesis', user?.email, initialProject.id],
    queryFn: async () => {
      console.log('[Workspace] Fetching project', initialProject.id);
      const projects = await base44.entities.SystemsSynthesis.filter({ user_email: user.email });
      const found = projects.find(p => p.id === initialProject.id);
      console.log('[Workspace] Project found:', !!found, 'raw_inputs:', found?.raw_inputs?.length);
      return found || initialProject;
    },
    initialData: initialProject,
    enabled: !!user,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    staleTime: 0, // Always consider stale, refetch aggressively
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4 md:p-8 pb-16">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{project.title}</h1>
              <div className="flex gap-2 mt-1">
                <Badge className="capitalize">{project.domain}</Badge>
                <Badge variant="outline">{project.difficulty}</Badge>
              </div>
            </div>
          </div>
          <Button variant="outline" onClick={() => setShowTutorial(true)}>
            <HelpCircle className="w-4 h-4 mr-2" />
            Tutorial
          </Button>
        </div>

        <Tabs defaultValue="input" className="w-full">
          <TabsList className="grid grid-cols-6 lg:grid-cols-12 mb-6">
            <TabsTrigger value="input">Input</TabsTrigger>
            <TabsTrigger value="generate">Generate</TabsTrigger>
            <TabsTrigger value="categorize">Categorize</TabsTrigger>
            <TabsTrigger value="relationships">Relationships</TabsTrigger>
            <TabsTrigger value="patterns">Patterns</TabsTrigger>
            <TabsTrigger value="design">Design</TabsTrigger>
            <TabsTrigger value="optimize">Optimize</TabsTrigger>
            <TabsTrigger value="ai-analyst">AI Analyst</TabsTrigger>
            <TabsTrigger value="visualize">Visualize</TabsTrigger>
            <TabsTrigger value="edit">Edit</TabsTrigger>
            <TabsTrigger value="export">Export</TabsTrigger>
            <TabsTrigger value="tutorial">Tutorial</TabsTrigger>
          </TabsList>

          <TabsContent value="input">
            <InputIngestion project={project} user={user} />
          </TabsContent>

          <TabsContent value="generate">
            <DataGeneration project={project} user={user} />
          </TabsContent>

          <TabsContent value="categorize">
            <AutoCategorization project={project} user={user} />
          </TabsContent>

          <TabsContent value="relationships">
            <RelationshipBuilder project={project} user={user} />
          </TabsContent>

          <TabsContent value="patterns">
            <PatternSurfacer project={project} user={user} />
          </TabsContent>

          <TabsContent value="design">
            <SystemDesigner project={project} user={user} />
          </TabsContent>

          <TabsContent value="optimize">
            <OptimizationEngine project={project} user={user} />
          </TabsContent>

          <TabsContent value="ai-analyst">
            <AIAnalyst project={project} user={user} />
          </TabsContent>

          <TabsContent value="visualize">
            <VisualizationSuite project={project} user={user} />
          </TabsContent>

          <TabsContent value="edit">
            <EditInterface project={project} user={user} />
          </TabsContent>

          <TabsContent value="export">
            <ExportInterface project={project} user={user} />
          </TabsContent>

          <TabsContent value="tutorial">
            <TutorialMode project={project} />
          </TabsContent>
        </Tabs>

        {showTutorial && (
          <TutorialMode 
            project={project} 
            difficulty={project.difficulty}
            onClose={() => setShowTutorial(false)} 
          />
        )}
      </div>
    </div>
  );
}