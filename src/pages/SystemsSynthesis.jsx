import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layers, Plus, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { motion } from "framer-motion";

import SynthesisProjectCard from "../components/synthesis/SynthesisProjectCard";
import CreateSynthesisDialog from "../components/synthesis/CreateSynthesisDialog";
import SynthesisWorkspace from "../components/synthesis/SynthesisWorkspace";

export default function SystemsSynthesis() {
  const [user, setUser] = useState(null);
  const [selectedDomain, setSelectedDomain] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [activeProject, setActiveProject] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser);
  }, []);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['systemsSynthesis', user?.email],
    queryFn: () => user ? base44.entities.SystemsSynthesis.filter({ user_email: user.email }, '-created_date') : [],
    enabled: !!user,
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (projectId) => base44.entities.SystemsSynthesis.delete(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const filteredProjects = projects.filter(p => {
    const domainMatch = selectedDomain === "all" || p.domain === selectedDomain;
    const difficultyMatch = selectedDifficulty === "all" || p.difficulty === selectedDifficulty;
    return domainMatch && difficultyMatch;
  });

  if (activeProject) {
    return (
      <SynthesisWorkspace 
        project={activeProject} 
        onBack={() => setActiveProject(null)}
        user={user}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-4 md:p-8 pb-16">
      <div className="max-w-6xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <Layers className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Systems Synthesis</h1>
              <p className="text-slate-600">Connect discrete information into organized, efficient systems</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-indigo-600">{projects.length}</p>
              <p className="text-sm text-slate-600">Total projects</p>
            </div>
          </div>
        </motion.div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg p-6 mb-8 border border-indigo-200">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-5 h-5 text-indigo-600" />
            <h3 className="font-semibold text-slate-900">Filter Projects</h3>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="domain" className="text-sm font-medium mb-2 block">Domain</Label>
              <Select value={selectedDomain} onValueChange={setSelectedDomain}>
                <SelectTrigger id="domain" className="bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Domains</SelectItem>
                  <SelectItem value="Business">Business</SelectItem>
                  <SelectItem value="Technology">Technology</SelectItem>
                  <SelectItem value="Healthcare">Healthcare</SelectItem>
                  <SelectItem value="Education">Education</SelectItem>
                  <SelectItem value="Finance">Finance</SelectItem>
                  <SelectItem value="Manufacturing">Manufacturing</SelectItem>
                  <SelectItem value="Logistics">Logistics</SelectItem>
                  <SelectItem value="Research">Research</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="difficulty" className="text-sm font-medium mb-2 block">Difficulty</Label>
              <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                <SelectTrigger id="difficulty" className="bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                  <SelectItem value="expert">Expert</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex justify-end mb-6">
          <Button 
            onClick={() => setShowCreateDialog(true)}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Synthesis Project
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project, index) => (
            <SynthesisProjectCard
              key={project.id}
              project={project}
              onClick={() => setActiveProject(project)}
              onDelete={(id) => deleteProjectMutation.mutate(id)}
              delay={index * 0.1}
            />
          ))}
        </div>

        {filteredProjects.length === 0 && !isLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <Layers className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <p className="text-slate-600 text-lg mb-4">No synthesis projects yet</p>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Project
            </Button>
          </motion.div>
        )}

        {showCreateDialog && (
          <CreateSynthesisDialog
            onClose={() => setShowCreateDialog(false)}
            user={user}
          />
        )}
      </div>
    </div>
  );
}