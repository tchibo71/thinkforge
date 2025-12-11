import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Edit } from "lucide-react";

export default function EditInterface({ project }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Edit className="w-5 h-5" />
          Edit Interface
        </CardTitle>
        <p className="text-sm text-slate-600">
          Manually edit and refine your synthesis
        </p>
      </CardHeader>
      <CardContent>
        <p className="text-center text-slate-500 py-8">
          Edit interface coming soon - manual refinement of all components
        </p>
      </CardContent>
    </Card>
  );
}