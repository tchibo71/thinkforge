import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GitBranch, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function RelationshipBuilder({ project, user }) {
  const [isBuilding, setIsBuilding] = useState(false);
  const queryClient = useQueryClient();

  const buildRelationshipsMutation = useMutation({
    mutationFn: async () => {
      setIsBuilding(true);

      const categories = project.auto_categories || [];
      if (categories.length === 0) {
        throw new Error("Categorize inputs first");
      }

      const prompt = `Analyze these categories and identify relationships between data elements.

Domain: ${project.domain}
Categories: ${JSON.stringify(categories, null, 2)}

Identify:
1. Direct causal relationships
2. Dependencies
3. Correlations
4. Hierarchical relationships
5. Feedback loops

Return as JSON with relationship_type being one of: causal, dependency, correlation, hierarchical, feedback. Strength is 0-1.

{
  "relationships": [
    {
      "node_a": "element name",
      "node_b": "element name",
      "relationship_type": "causal",
      "strength": 0.8
    }
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            relationships: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  node_a: { type: "string" },
                  node_b: { type: "string" },
                  relationship_type: { type: "string" },
                  strength: { type: "number" }
                }
              }
            }
          }
        }
      });

      return base44.entities.SystemsSynthesis.update(project.id, {
        relationships: response.relationships
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      setIsBuilding(false);
    },
    onError: (error) => {
      alert(error.message);
      setIsBuilding(false);
    }
  });

  const relationships = project.relationships || [];
  
  const relationshipColors = {
    causal: "bg-red-100 text-red-700",
    dependency: "bg-blue-100 text-blue-700",
    correlation: "bg-purple-100 text-purple-700",
    hierarchical: "bg-green-100 text-green-700",
    feedback: "bg-orange-100 text-orange-700"
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="w-5 h-5" />
            Relationship Builder
          </CardTitle>
          <p className="text-sm text-slate-600">
            Identify connections and dependencies between data elements
          </p>
        </CardHeader>
        <CardContent>
          <Button
            onClick={() => buildRelationshipsMutation.mutate()}
            disabled={isBuilding || (project.auto_categories || []).length === 0}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
          >
            {isBuilding ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing Relationships...
              </>
            ) : (
              <>
                <GitBranch className="w-4 h-4 mr-2" />
                Build Relationships
              </>
            )}
          </Button>

          {(project.auto_categories || []).length === 0 && (
            <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded mt-4">
              Complete auto-categorization first
            </p>
          )}
        </CardContent>
      </Card>

      {relationships.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Identified Relationships ({relationships.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {relationships.map((rel, index) => (
                <div key={index} className="p-4 bg-slate-50 rounded-lg border flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <span className="font-medium text-slate-900">{rel.node_a}</span>
                    <Badge className={relationshipColors[rel.relationship_type]}>
                      {rel.relationship_type}
                    </Badge>
                    <span className="font-medium text-slate-900">{rel.node_b}</span>
                  </div>
                  <Badge variant="outline">
                    {Math.round(rel.strength * 100)}%
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}