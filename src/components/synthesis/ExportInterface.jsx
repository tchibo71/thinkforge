import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileText, Image, FileJson, GitBranch, Package } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export default function ExportInterface({ project }) {
  const [selectedFormats, setSelectedFormats] = useState(['markdown']);
  const [isExporting, setIsExporting] = useState(false);

  const inputs = project.raw_inputs || [];
  const relationships = project.relationships || [];
  const patterns = project.patterns || [];
  const proposals = project.proposals || [];

  const formats = [
    { id: 'markdown', label: 'Markdown Summary', icon: FileText },
    { id: 'json', label: 'JSON Graph', icon: FileJson },
    { id: 'graphml', label: 'GraphML', icon: GitBranch },
    { id: 'dot', label: 'DOT (Graphviz)', icon: GitBranch }
  ];

  const toggleFormat = (formatId) => {
    setSelectedFormats(prev => 
      prev.includes(formatId) ? prev.filter(f => f !== formatId) : [...prev, formatId]
    );
  };

  const generateMarkdown = () => {
    let md = `# ${project.name}\n\n`;
    md += `**Domain:** ${project.domain}\n`;
    md += `**Created:** ${new Date(project.created_date).toLocaleDateString()}\n\n`;
    
    md += `## Facts (${inputs.length})\n\n`;
    inputs.forEach((inp, i) => {
      md += `${i + 1}. ${inp.content}`;
      if (inp.classification?.primary_bucket) {
        md += ` [${inp.classification.primary_bucket}]`;
      }
      md += '\n';
    });

    md += `\n## Relationships (${relationships.length})\n\n`;
    relationships.forEach((rel, i) => {
      md += `${i + 1}. [${rel.from_index}] --${rel.type}--> [${rel.to_index}] (conf: ${rel.confidence.toFixed(2)})\n`;
    });

    md += `\n## Patterns (${patterns.length})\n\n`;
    patterns.forEach((pattern, i) => {
      md += `### ${pattern.type}\n`;
      md += `- **Impact:** ${(pattern.impact_score * 100).toFixed(0)}%\n`;
      md += `- **Description:** ${pattern.description}\n\n`;
    });

    md += `\n## System Proposals (${proposals.length})\n\n`;
    proposals.forEach((proposal, i) => {
      md += `### ${proposal.name}\n`;
      md += `${proposal.description}\n\n`;
    });

    return md;
  };

  const generateJSON = () => {
    return JSON.stringify({
      nodes: inputs.map((inp, i) => ({
        id: i,
        label: inp.content,
        bucket: inp.classification?.primary_bucket,
        metadata: inp
      })),
      edges: relationships.map(rel => ({
        source: rel.from_index,
        target: rel.to_index,
        type: rel.type,
        weight: rel.confidence
      })),
      patterns: patterns,
      proposals: proposals
    }, null, 2);
  };

  const generateGraphML = () => {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<graphml xmlns="http://graphml.graphdrawing.org/xmlns">\n';
    xml += '  <graph id="G" edgedefault="directed">\n';
    
    inputs.forEach((inp, i) => {
      xml += `    <node id="n${i}">\n`;
      xml += `      <data key="label">${inp.content}</data>\n`;
      xml += `    </node>\n`;
    });

    relationships.forEach((rel, i) => {
      xml += `    <edge id="e${i}" source="n${rel.from_index}" target="n${rel.to_index}">\n`;
      xml += `      <data key="weight">${rel.confidence}</data>\n`;
      xml += `    </edge>\n`;
    });

    xml += '  </graph>\n</graphml>';
    return xml;
  };

  const generateDOT = () => {
    let dot = `digraph "${project.name}" {\n`;
    dot += '  node [shape=box];\n';
    
    inputs.forEach((inp, i) => {
      dot += `  n${i} [label="${inp.content.substring(0, 30)}..."];\n`;
    });

    relationships.forEach(rel => {
      dot += `  n${rel.from_index} -> n${rel.to_index} [label="${rel.type}"];\n`;
    });

    dot += '}';
    return dot;
  };

  const downloadFile = (content, filename, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    setIsExporting(true);
    
    // Track telemetry
    const { trackExport } = await import('./TelemetryService');
    trackExport(project, selectedFormats);

    try {
      if (selectedFormats.includes('markdown')) {
        const md = generateMarkdown();
        downloadFile(md, `${project.name}_summary.md`, 'text/markdown');
      }

      if (selectedFormats.includes('json')) {
        const json = generateJSON();
        downloadFile(json, `${project.name}_graph.json`, 'application/json');
      }

      if (selectedFormats.includes('graphml')) {
        const graphml = generateGraphML();
        downloadFile(graphml, `${project.name}_graph.graphml`, 'application/xml');
      }

      if (selectedFormats.includes('dot')) {
        const dot = generateDOT();
        downloadFile(dot, `${project.name}_graph.dot`, 'text/plain');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPackage = async () => {
    // For now, export all formats individually
    setSelectedFormats(['markdown', 'json', 'graphml', 'dot']);
    await handleExport();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="w-5 h-5" />
          Export
        </CardTitle>
        <p className="text-sm text-slate-600">
          Export in multiple formats
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          {formats.map(format => {
            const Icon = format.icon;
            return (
              <div key={format.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                <Checkbox
                  id={format.id}
                  checked={selectedFormats.includes(format.id)}
                  onCheckedChange={() => toggleFormat(format.id)}
                />
                <Icon className="w-5 h-5 text-slate-600" />
                <Label htmlFor={format.id} className="flex-1 cursor-pointer">
                  {format.label}
                </Label>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3">
          <Button
            onClick={handleExport}
            disabled={isExporting || selectedFormats.length === 0}
            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Selected ({selectedFormats.length})
          </Button>
          <Button
            onClick={handleExportPackage}
            disabled={isExporting}
            variant="outline"
          >
            <Package className="w-4 h-4 mr-2" />
            Export All
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}