import React, { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Grid3X3, RotateCcw, Plus, X } from "lucide-react";
import { motion } from "framer-motion";

const quadrantInfo = {
  "high-impact-high-uncertainty": {
    title: "Monitor Closely",
    description: "High impact but uncertain - requires contingency planning",
    color: "bg-orange-100 border-orange-300",
    textColor: "text-orange-800"
  },
  "high-impact-low-uncertainty": {
    title: "Key Drivers",
    description: "High impact and predictable - focus your strategy here",
    color: "bg-green-100 border-green-300",
    textColor: "text-green-800"
  },
  "low-impact-high-uncertainty": {
    title: "Watch List",
    description: "Low impact but unpredictable - keep an eye on these",
    color: "bg-yellow-100 border-yellow-300",
    textColor: "text-yellow-800"
  },
  "low-impact-low-uncertainty": {
    title: "Background Factors",
    description: "Low impact and predictable - minimal attention needed",
    color: "bg-slate-100 border-slate-300",
    textColor: "text-slate-700"
  }
};

export default function ImpactUncertaintyMatrix({ exercise, keyPoints = [] }) {
  const [variables, setVariables] = useState(() => {
    // Initialize from key_points or provide defaults
    const points = exercise?.key_points || keyPoints || [];
    return points.slice(0, 8).map((point, index) => ({
      id: `var-${index}`,
      label: point.length > 30 ? point.substring(0, 30) + "..." : point,
      fullLabel: point,
      placed: false,
      x: null,
      y: null
    }));
  });
  
  const [customVariable, setCustomVariable] = useState("");
  const matrixRef = useRef(null);
  const [draggingId, setDraggingId] = useState(null);

  const getQuadrant = (x, y) => {
    const impactHigh = x > 50;
    const uncertaintyHigh = y < 50; // Y is inverted (0 at top)
    
    if (impactHigh && uncertaintyHigh) return "high-impact-high-uncertainty";
    if (impactHigh && !uncertaintyHigh) return "high-impact-low-uncertainty";
    if (!impactHigh && uncertaintyHigh) return "low-impact-high-uncertainty";
    return "low-impact-low-uncertainty";
  };

  const handleDragStart = (e, id) => {
    setDraggingId(id);
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    
    if (!matrixRef.current) return;
    
    const rect = matrixRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    // Clamp values between 5 and 95 to keep items visible
    const clampedX = Math.max(5, Math.min(95, x));
    const clampedY = Math.max(5, Math.min(95, y));
    
    setVariables(prev => prev.map(v => 
      v.id === id ? { ...v, placed: true, x: clampedX, y: clampedY } : v
    ));
    setDraggingId(null);
  };

  const removeFromMatrix = (id) => {
    setVariables(prev => prev.map(v => 
      v.id === id ? { ...v, placed: false, x: null, y: null } : v
    ));
  };

  const resetAll = () => {
    setVariables(prev => prev.map(v => ({ ...v, placed: false, x: null, y: null })));
  };

  const addCustomVariable = () => {
    if (!customVariable.trim()) return;
    const newVar = {
      id: `var-custom-${Date.now()}`,
      label: customVariable.length > 30 ? customVariable.substring(0, 30) + "..." : customVariable,
      fullLabel: customVariable,
      placed: false,
      x: null,
      y: null
    };
    setVariables(prev => [...prev, newVar]);
    setCustomVariable("");
  };

  const unplacedVariables = variables.filter(v => !v.placed);
  const placedVariables = variables.filter(v => v.placed);

  return (
    <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Grid3X3 className="w-5 h-5 text-purple-600" />
            Impact-Uncertainty Matrix
          </CardTitle>
          <Button variant="outline" size="sm" onClick={resetAll}>
            <RotateCcw className="w-4 h-4 mr-1" />
            Reset
          </Button>
        </div>
        <p className="text-sm text-slate-600">
          Drag variables onto the matrix to analyze by Impact (X) and Uncertainty (Y)
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Unplaced Variables */}
        <div className="flex flex-wrap gap-2 min-h-[40px] p-3 bg-white rounded-lg border-2 border-dashed border-slate-300">
          {unplacedVariables.length === 0 ? (
            <p className="text-sm text-slate-400 italic">All variables placed on matrix</p>
          ) : (
            unplacedVariables.map(variable => (
              <motion.div
                key={variable.id}
                draggable
                onDragStart={(e) => handleDragStart(e, variable.id)}
                className="cursor-grab active:cursor-grabbing"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Badge 
                  className="bg-purple-100 text-purple-800 hover:bg-purple-200 px-3 py-1.5 text-sm"
                  title={variable.fullLabel}
                >
                  {variable.label}
                </Badge>
              </motion.div>
            ))
          )}
        </div>

        {/* Add Custom Variable */}
        <div className="flex gap-2">
          <input
            type="text"
            value={customVariable}
            onChange={(e) => setCustomVariable(e.target.value)}
            placeholder="Add custom variable..."
            className="flex-1 px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-purple-300 focus:border-purple-400"
            onKeyDown={(e) => e.key === 'Enter' && addCustomVariable()}
          />
          <Button size="sm" onClick={addCustomVariable} disabled={!customVariable.trim()}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>

        {/* Matrix Grid */}
        <div className="relative">
          {/* Y-Axis Label */}
          <div className="absolute -left-2 top-1/2 -translate-y-1/2 -rotate-90 text-xs font-semibold text-slate-600 whitespace-nowrap">
            ← Low Uncertainty — High Uncertainty →
          </div>
          
          <div 
            ref={matrixRef}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="ml-6 relative aspect-square max-w-[500px] mx-auto border-2 border-slate-400 rounded-lg overflow-hidden"
          >
            {/* Quadrant Backgrounds */}
            <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
              <div className="bg-orange-50 border-r border-b border-slate-300 p-2">
                <span className="text-xs font-semibold text-orange-700">Monitor Closely</span>
              </div>
              <div className="bg-yellow-50 border-b border-slate-300 p-2">
                <span className="text-xs font-semibold text-yellow-700">Watch List</span>
              </div>
              <div className="bg-green-50 border-r border-slate-300 p-2 flex flex-col justify-end">
                <span className="text-xs font-semibold text-green-700">Key Drivers</span>
              </div>
              <div className="bg-slate-50 p-2 flex flex-col justify-end">
                <span className="text-xs font-semibold text-slate-600">Background</span>
              </div>
            </div>

            {/* Axis Lines */}
            <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-400" />
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-400" />

            {/* Placed Variables */}
            {placedVariables.map(variable => {
              const quadrant = getQuadrant(variable.x, variable.y);
              const info = quadrantInfo[quadrant];
              
              return (
                <motion.div
                  key={variable.id}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute transform -translate-x-1/2 -translate-y-1/2 z-10"
                  style={{ left: `${variable.x}%`, top: `${variable.y}%` }}
                  draggable
                  onDragStart={(e) => handleDragStart(e, variable.id)}
                >
                  <div 
                    className={`relative group cursor-grab active:cursor-grabbing px-2 py-1 rounded-lg border-2 shadow-md ${info.color} ${info.textColor}`}
                    title={variable.fullLabel}
                  >
                    <span className="text-xs font-medium whitespace-nowrap">
                      {variable.label.length > 15 ? variable.label.substring(0, 15) + "..." : variable.label}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromMatrix(variable.id);
                      }}
                      className="absolute -top-2 -right-2 w-4 h-4 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* X-Axis Label */}
          <div className="text-center mt-2 text-xs font-semibold text-slate-600">
            ← Low Impact — High Impact →
          </div>
        </div>

        {/* Quadrant Legend */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {Object.entries(quadrantInfo).map(([key, info]) => (
            <div key={key} className={`p-2 rounded border ${info.color}`}>
              <span className={`font-semibold ${info.textColor}`}>{info.title}:</span>
              <span className="text-slate-600 ml-1">{info.description}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}