import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileJson, FileText } from "lucide-react";

export default function ExportInterface({ project }) {
  const handleExportJSON = () => {
    const dataStr = JSON.stringify(project, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `${project.title.replace(/\s+/g, '_')}_synthesis.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleExportText = () => {
    let text = `Systems Synthesis Project: ${project.title}\n`;
    text += `Domain: ${project.domain} | Difficulty: ${project.difficulty}\n\n`;
    text += `=== INPUTS (${(project.raw_inputs || []).length}) ===\n`;
    (project.raw_inputs || []).forEach((inp, i) => {
      text += `${i + 1}. ${inp.content} (${inp.source})\n`;
    });
    text += `\n=== CATEGORIES (${(project.auto_categories || []).length}) ===\n`;
    (project.auto_categories || []).forEach(cat => {
      text += `\n${cat.category_name} (${Math.round(cat.confidence * 100)}% confidence):\n`;
      cat.items.forEach(item => text += `  - ${item}\n`);
    });
    text += `\n=== RELATIONSHIPS (${(project.relationships || []).length}) ===\n`;
    (project.relationships || []).forEach(rel => {
      text += `${rel.node_a} --[${rel.relationship_type}]--> ${rel.node_b} (${Math.round(rel.strength * 100)}%)\n`;
    });
    
    const dataUri = 'data:text/plain;charset=utf-8,'+ encodeURIComponent(text);
    const exportFileDefaultName = `${project.title.replace(/\s+/g, '_')}_synthesis.txt`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="w-5 h-5" />
          Export Interface
        </CardTitle>
        <p className="text-sm text-slate-600">
          Export your synthesis project in various formats
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button onClick={handleExportJSON} className="w-full" variant="outline">
          <FileJson className="w-4 h-4 mr-2" />
          Export as JSON
        </Button>
        <Button onClick={handleExportText} className="w-full" variant="outline">
          <FileText className="w-4 h-4 mr-2" />
          Export as Text Report
        </Button>
      </CardContent>
    </Card>
  );
}