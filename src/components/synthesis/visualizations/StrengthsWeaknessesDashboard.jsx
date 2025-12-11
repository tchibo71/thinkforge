import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, AlertTriangle, Shield, Activity, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

export default function StrengthsWeaknessesDashboard({ project }) {
  const patterns = project.patterns || [];
  const relationships = project.relationships || [];
  const inputs = project.raw_inputs || [];

  const bottlenecks = patterns.filter(p => p.type === 'bottleneck');
  const leveragePoints = patterns.filter(p => p.type === 'leverage_point');
  const risks = patterns.filter(p => p.type === 'contradiction' || p.impact_score > 0.7);
  
  const resourceUtil = inputs.filter(inp => inp.classification?.primary_bucket === 'resource').length / Math.max(inputs.length, 1) * 100;

  const kpis = [
    { 
      label: 'Bottlenecks',
      value: bottlenecks.length,
      icon: AlertTriangle,
      color: 'text-red-600',
      bg: 'bg-red-50',
      description: 'High-degree nodes constraining flow'
    },
    {
      label: 'Leverage Points',
      value: leveragePoints.length,
      icon: Sparkles,
      color: 'text-green-600',
      bg: 'bg-green-50',
      description: 'Nodes with high cascade potential'
    },
    {
      label: 'Risk Exposure',
      value: risks.length,
      icon: Shield,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      description: 'High-impact patterns and contradictions'
    },
    {
      label: 'Resource Utilization',
      value: `${resourceUtil.toFixed(0)}%`,
      icon: Activity,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      description: 'Percentage of facts classified as resources'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <Card key={i} className={kpi.bg}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-slate-700">
                    {kpi.label}
                  </CardTitle>
                  <Icon className={`w-5 h-5 ${kpi.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className={`text-3xl font-bold ${kpi.color}`}>{kpi.value}</div>
                <p className="text-xs text-slate-600 mt-2">{kpi.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Top Patterns */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Top Impact Patterns</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {patterns.slice(0, 5).map((pattern, i) => (
              <div key={i} className="p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm">{pattern.type}</span>
                  <Badge>{(pattern.impact_score * 100).toFixed(0)}%</Badge>
                </div>
                <Progress value={pattern.impact_score * 100} className="h-2 mb-2" />
                <p className="text-xs text-slate-600">{pattern.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}