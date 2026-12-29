import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DealDashboardCard({ completed }) {
  return (
    <Card className="mb-8 border-none bg-gradient-to-r from-teal-600 to-emerald-700 text-white shadow-xl">
      <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <Handshake className="h-8 w-8 flex-shrink-0" />
        <div className="flex-1">
          <h2 className="text-2xl font-bold">Real Deal</h2>
          <p className="text-teal-50">Incentive & second-order thinking · {completed} completed</p>
        </div>
        <Button asChild className="bg-white text-teal-700 hover:bg-teal-50">
          <Link to="/DealBehindDeal">Start Practicing <ChevronRight /></Link>
        </Button>
      </CardContent>
    </Card>
  );
}