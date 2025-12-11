import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DollarSign, Plus, Trash2, Calculator } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function ProfitModelBuilder({ project, user }) {
  const [revenueStreams, setRevenueStreams] = useState(project.profit_model?.revenue_streams || []);
  const [costCenters, setCostCenters] = useState(project.profit_model?.cost_centers || []);
  const queryClient = useQueryClient();

  const [newRevenue, setNewRevenue] = useState({ name: '', formula: '', linkedNodes: [] });
  const [newCost, setNewCost] = useState({ name: '', formula: '', linkedNodes: [] });

  const inputs = project.raw_inputs || [];

  const saveProfitModelMutation = useMutation({
    mutationFn: async () => {
      return base44.entities.SystemsSynthesis.update(project.id, {
        profit_model: {
          revenue_streams: revenueStreams,
          cost_centers: costCenters,
          last_updated: new Date().toISOString(),
          updated_by: user.email
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['systemsSynthesis'] });
    }
  });

  const addRevenue = () => {
    if (newRevenue.name && newRevenue.formula) {
      setRevenueStreams([...revenueStreams, newRevenue]);
      setNewRevenue({ name: '', formula: '', linkedNodes: [] });
    }
  };

  const addCost = () => {
    if (newCost.name && newCost.formula) {
      setCostCenters([...costCenters, newCost]);
      setNewCost({ name: '', formula: '', linkedNodes: [] });
    }
  };

  const totalRevenue = revenueStreams.reduce((sum, r) => {
    try {
      return sum + eval(r.formula.replace(/[^0-9+\-*/.()]/g, ''));
    } catch {
      return sum;
    }
  }, 0);

  const totalCost = costCenters.reduce((sum, c) => {
    try {
      return sum + eval(c.formula.replace(/[^0-9+\-*/.()]/g, ''));
    } catch {
      return sum;
    }
  }, 0);

  const profit = totalRevenue - totalCost;
  const roi = totalCost > 0 ? ((profit / totalCost) * 100).toFixed(1) : 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card className="bg-green-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-700">${totalRevenue.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card className="bg-red-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-700">${totalCost.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Profit / ROI</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-700">${profit.toFixed(2)}</p>
            <p className="text-sm text-blue-600">{roi}% ROI</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Revenue Streams */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <DollarSign className="w-5 h-5 text-green-600" />
              Revenue Streams
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {revenueStreams.map((stream, i) => (
              <div key={i} className="p-3 bg-green-50 rounded-lg border">
                <div className="flex items-start justify-between mb-2">
                  <span className="font-semibold text-sm">{stream.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setRevenueStreams(revenueStreams.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
                <code className="text-xs bg-white p-2 rounded block">{stream.formula}</code>
                {stream.linkedNodes?.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {stream.linkedNodes.map(nodeIdx => (
                      <Badge key={nodeIdx} variant="outline" className="text-xs">
                        [{nodeIdx}]
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div className="space-y-2">
              <Input
                placeholder="Stream name"
                value={newRevenue.name}
                onChange={(e) => setNewRevenue({ ...newRevenue, name: e.target.value })}
              />
              <Input
                placeholder="Formula (e.g., 100 * 50)"
                value={newRevenue.formula}
                onChange={(e) => setNewRevenue({ ...newRevenue, formula: e.target.value })}
              />
              <Button onClick={addRevenue} className="w-full" variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Add Revenue Stream
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Cost Centers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calculator className="w-5 h-5 text-red-600" />
              Cost Centers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {costCenters.map((cost, i) => (
              <div key={i} className="p-3 bg-red-50 rounded-lg border">
                <div className="flex items-start justify-between mb-2">
                  <span className="font-semibold text-sm">{cost.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCostCenters(costCenters.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
                <code className="text-xs bg-white p-2 rounded block">{cost.formula}</code>
                {cost.linkedNodes?.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {cost.linkedNodes.map(nodeIdx => (
                      <Badge key={nodeIdx} variant="outline" className="text-xs">
                        [{nodeIdx}]
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div className="space-y-2">
              <Input
                placeholder="Cost name"
                value={newCost.name}
                onChange={(e) => setNewCost({ ...newCost, name: e.target.value })}
              />
              <Input
                placeholder="Formula (e.g., 50 * 10)"
                value={newCost.formula}
                onChange={(e) => setNewCost({ ...newCost, formula: e.target.value })}
              />
              <Button onClick={addCost} className="w-full" variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Add Cost Center
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Button
        onClick={() => saveProfitModelMutation.mutate()}
        disabled={saveProfitModelMutation.isPending}
        className="w-full bg-gradient-to-r from-green-600 to-emerald-600"
      >
        <DollarSign className="w-4 h-4 mr-2" />
        Save Profit Model
      </Button>
    </div>
  );
}