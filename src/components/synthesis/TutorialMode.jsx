import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const tutorialSteps = [
  {
    title: "1. Input Ingestion",
    description: "Add discrete data points, facts, or observations. These are the raw materials for your system.",
    tips: ["Be specific and factual", "Include source information", "Add 5-10+ inputs for best results"]
  },
  {
    title: "2. Data Generation",
    description: "Use AI to generate additional relevant data points based on your domain and context.",
    tips: ["Helpful when you need more data", "Contextually appropriate for your domain", "Speeds up initial setup"]
  },
  {
    title: "3. Auto-Categorization",
    description: "AI automatically groups your inputs into logical categories with confidence scores.",
    tips: ["Reveals hidden structure", "Identifies themes", "Foundation for relationships"]
  },
  {
    title: "4. Relationship Builder",
    description: "Map connections between elements: causal, dependency, correlation, hierarchical, and feedback loops.",
    tips: ["Shows system dynamics", "Identifies critical paths", "Reveals leverage points"]
  },
  {
    title: "5. Pattern Surfacer",
    description: "Detect recurring patterns and themes across your data for deeper insights.",
    tips: ["Identifies trends", "Spots opportunities", "Highlights risks"]
  },
  {
    title: "6. System Designer",
    description: "Design the architecture: define components, inputs, outputs, and data flows.",
    tips: ["Start simple", "Focus on core flows", "Iterate and refine"]
  },
  {
    title: "7. Optimization Engine",
    description: "Analyze efficiency, profitability, and scalability. Get AI recommendations for improvement.",
    tips: ["Identify bottlenecks", "Find cost savings", "Improve throughput"]
  },
  {
    title: "8. Visualization",
    description: "Generate visual representations: charts, graphs, network diagrams for easy understanding.",
    tips: ["Share with stakeholders", "Aid decision-making", "Document your system"]
  },
  {
    title: "9. Edit & Refine",
    description: "Manually adjust any component: categories, relationships, flows, or metrics.",
    tips: ["Incorporate domain expertise", "Correct AI assumptions", "Add nuance"]
  },
  {
    title: "10. Export",
    description: "Export your completed synthesis as JSON, PDF, or interactive format for implementation.",
    tips: ["Share with team", "Archive for reference", "Use in other tools"]
  }
];

export default function TutorialMode({ project }) {
  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <BookOpen className="w-6 h-6" />
            Systems Synthesis Tutorial
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-purple-100">
            Learn how to transform discrete information into organized, efficient, profitable systems.
            Follow these steps to master systems synthesis.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {tutorialSteps.map((step, index) => (
          <Card key={index}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{step.title}</CardTitle>
                <Badge variant="outline">{index + 1}/10</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-slate-700">{step.description}</p>
              <div className="bg-indigo-50 p-3 rounded-lg">
                <p className="text-sm font-medium text-indigo-900 mb-2">💡 Tips:</p>
                <ul className="text-sm text-indigo-700 space-y-1">
                  {step.tips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <ArrowRight className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}