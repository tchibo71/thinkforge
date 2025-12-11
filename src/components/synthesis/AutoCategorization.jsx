import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FolderTree, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default function AutoCategorization({ project, user }) {
  const [isCategorizing, setIsCategorizing] = useState(false);
  const queryClient = useQueryClient();

  const categorizeMutation = useMutation({
    mutationFn: async () => {
      setIsCategorizing(true);

      const inputs = project.raw_inputs || [];
      if (inputs.length === 0) {
        throw new Error("No inputs to categorize");
      }

      const prompt = `Analyze the following data inputs and automatically categorize them into logical groups.

Domain: ${project.domain}
Inputs:
${inputs.map((inp, i) => `${i + 1}. ${inp.content}`).join('\n')}

Create 3-7 meaningful categories and assign each input to one or more categories. Also provide a confidence score (0-1) for each category.

Return as JSON:
{
  "categories": [
    {
      "category_name": "...",
      "items": ["input content 1", "input content 2"],
      "confidence": 0.85
    }
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            categories: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  category_name: { type: "string" },
                  items: { type: "array", items: { type: "string" } },
                  confidence: { type: "number" }
                }
              }
            }
          }
        }
      });

      return base44.entities.SystemsSynthesis.update(project.id, {
        auto_categories: response.categories
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
      setIsCategorizing(false);
    },
    onError: (error) => {
      alert(error.message);
      setIsCategorizing(false);
    }
  });

  const categories = project.auto_categories || [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderTree className="w-5 h-5" />
            Auto-Categorization
          </CardTitle>
          <p className="text-sm text-slate-600">
            AI-powered automatic categorization of your inputs
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => categorizeMutation.mutate()}
            disabled={isCategorizing || (project.raw_inputs || []).length === 0}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
          >
            {isCategorizing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <FolderTree className="w-4 h-4 mr-2" />
                Auto-Categorize Inputs
              </>
            )}
          </Button>

          {(project.raw_inputs || []).length === 0 && (
            <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded">
              Add inputs first before categorizing
            </p>
          )}
        </CardContent>
      </Card>

      {categories.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Categories ({categories.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categories.map((cat, index) => (
                <div key={index} className="p-4 bg-slate-50 rounded-lg border">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-slate-900">{cat.category_name}</h3>
                    <Badge variant="outline">
                      {Math.round(cat.confidence * 100)}% confidence
                    </Badge>
                  </div>
                  <Progress value={cat.confidence * 100} className="mb-3" />
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-700">Items:</p>
                    {cat.items.map((item, i) => (
                      <div key={i} className="text-sm text-slate-600 pl-4 border-l-2 border-indigo-200">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}