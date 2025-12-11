import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Box } from "lucide-react";

export default function SystemDesigner({ project }) {
  const design = project.system_design || { components: [], flows: [] };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Box className="w-5 h-5" />
          System Designer
        </CardTitle>
        <p className="text-sm text-slate-600">
          Design the architecture of your synthesized system
        </p>
      </CardHeader>
      <CardContent>
        <p className="text-center text-slate-500 py-8">
          System designer coming soon - design components, flows, and architecture
        </p>
      </CardContent>
    </Card>
  );
}