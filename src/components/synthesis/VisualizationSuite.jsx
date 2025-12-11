import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart } from "lucide-react";

export default function VisualizationSuite({ project }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChart className="w-5 h-5" />
          Visualization Suite
        </CardTitle>
        <p className="text-sm text-slate-600">
          Visual representations of your system
        </p>
      </CardHeader>
      <CardContent>
        <p className="text-center text-slate-500 py-8">
          Visualization suite coming soon - charts, graphs, network diagrams
        </p>
      </CardContent>
    </Card>
  );
}