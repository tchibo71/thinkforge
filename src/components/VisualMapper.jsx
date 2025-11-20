import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, GitBranch } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function VisualMapper({ mode = "general", onMapChange }) {
  const [nodes, setNodes] = useState(
    mode === "irac" 
      ? [
          { id: 1, type: "issue", label: "Issue", content: "" },
          { id: 2, type: "rule", label: "Rule", content: "" },
          { id: 3, type: "application", label: "Application", content: "" },
          { id: 4, type: "conclusion", label: "Conclusion", content: "" }
        ]
      : [{ id: 1, type: "main", label: "Main Point", content: "" }]
  );

  const addNode = () => {
    const newNode = {
      id: Date.now(),
      type: mode === "irac" ? "analysis" : "supporting",
      label: mode === "irac" ? "Additional Analysis" : "Supporting Point",
      content: ""
    };
    setNodes([...nodes, newNode]);
  };

  const updateNode = (id, field, value) => {
    const updated = nodes.map(node => 
      node.id === id ? { ...node, [field]: value } : node
    );
    setNodes(updated);
    onMapChange?.(updated);
  };

  const deleteNode = (id) => {
    if (nodes.length <= 1) return;
    setNodes(nodes.filter(node => node.id !== id));
  };

  const getNodeColor = (type) => {
    const colors = {
      issue: "border-red-300 bg-red-50",
      rule: "border-blue-300 bg-blue-50",
      application: "border-green-300 bg-green-50",
      conclusion: "border-purple-300 bg-purple-50",
      main: "border-purple-300 bg-purple-50",
      supporting: "border-blue-300 bg-blue-50",
      analysis: "border-green-300 bg-green-50"
    };
    return colors[type] || "border-slate-300 bg-slate-50";
  };

  return (
    <Card className="border-2 border-purple-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-purple-600" />
            <CardTitle className="text-lg">
              {mode === "irac" ? "IRAC Structure Map" : "Logic Map"}
            </CardTitle>
          </div>
          <Button onClick={addNode} size="sm" variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Add Node
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <AnimatePresence>
          {nodes.map((node, index) => (
            <motion.div
              key={node.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: index * 0.05 }}
            >
              <div className={`p-4 rounded-lg border-2 ${getNodeColor(node.type)}`}>
                <div className="flex items-center justify-between mb-2">
                  <Input
                    value={node.label}
                    onChange={(e) => updateNode(node.id, "label", e.target.value)}
                    className="text-sm font-semibold bg-white max-w-[200px]"
                    placeholder="Node label"
                  />
                  {nodes.length > (mode === "irac" ? 4 : 1) && (
                    <Button
                      onClick={() => deleteNode(node.id)}
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                <Textarea
                  value={node.content}
                  onChange={(e) => updateNode(node.id, "content", e.target.value)}
                  placeholder={`Enter your ${node.label.toLowerCase()}...`}
                  className="bg-white min-h-[80px]"
                />
                {index < nodes.length - 1 && (
                  <div className="flex justify-center mt-2">
                    <div className="w-0.5 h-4 bg-slate-300" />
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}