import React, { useRef, useEffect, useState } from "react";
import { useSelection } from "../VisualizationSuite";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NodeLinkGraph({ project }) {
  const { selectedNodes, setSelectedNodes } = useSelection();
  const canvasRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState(null);

  const inputs = project.raw_inputs || [];
  const relationships = project.relationships || [];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth * 2;
    const height = canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Simple force-directed layout
    const nodes = inputs.map((inp, i) => ({
      id: i,
      x: (width / 4) + Math.cos(i / inputs.length * Math.PI * 2) * 150,
      y: (height / 4) + Math.sin(i / inputs.length * Math.PI * 2) * 150,
      label: inp.content?.substring(0, 20)
    }));

    // Apply zoom and pan
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // Draw edges
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    relationships.forEach(rel => {
      const from = nodes[rel.from_index];
      const to = nodes[rel.to_index];
      if (!from || !to) return;

      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      // Arrow
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const arrowLen = 10;
      ctx.beginPath();
      ctx.moveTo(to.x - arrowLen * Math.cos(angle - Math.PI / 6), to.y - arrowLen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(to.x, to.y);
      ctx.lineTo(to.x - arrowLen * Math.cos(angle + Math.PI / 6), to.y - arrowLen * Math.sin(angle + Math.PI / 6));
      ctx.stroke();
    });

    // Draw nodes
    nodes.forEach(node => {
      const isSelected = selectedNodes.includes(node.id);
      const isHovered = hoveredNode === node.id;

      ctx.beginPath();
      ctx.arc(node.x, node.y, isSelected ? 12 : 8, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#3b82f6' : isHovered ? '#60a5fa' : '#94a3b8';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    ctx.restore();
  }, [inputs, relationships, zoom, pan, selectedNodes, hoveredNode]);

  const handleClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - pan.x) / zoom;
    const y = (e.clientY - rect.top - pan.y) / zoom;

    // Check if clicked on a node
    const clickedNode = inputs.findIndex((_, i) => {
      const nodeX = (rect.width / 4) + Math.cos(i / inputs.length * Math.PI * 2) * 150;
      const nodeY = (rect.height / 4) + Math.sin(i / inputs.length * Math.PI * 2) * 150;
      const dist = Math.sqrt((x - nodeX) ** 2 + (y - nodeY) ** 2);
      return dist < 15;
    });

    if (clickedNode !== -1) {
      setSelectedNodes(prev => 
        prev.includes(clickedNode) ? prev.filter(n => n !== clickedNode) : [...prev, clickedNode]
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setZoom(z => Math.min(z + 0.2, 3))}>
          <ZoomIn className="w-4 h-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => setZoom(z => Math.max(z - 0.2, 0.5))}>
          <ZoomOut className="w-4 h-4" />
        </Button>
        <Badge variant="outline">Zoom: {(zoom * 100).toFixed(0)}%</Badge>
      </div>
      <div className="relative border-2 rounded-lg bg-slate-50" style={{ height: '500px' }}>
        <canvas 
          ref={canvasRef} 
          className="w-full h-full cursor-pointer"
          onClick={handleClick}
        />
      </div>
      {hoveredNode !== null && inputs[hoveredNode] && (
        <Card className="p-3 absolute top-4 right-4 max-w-xs">
          <p className="text-sm font-semibold">Node {hoveredNode}</p>
          <p className="text-xs text-slate-600">{inputs[hoveredNode].content}</p>
        </Card>
      )}
    </div>
  );
}