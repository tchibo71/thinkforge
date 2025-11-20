import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Info } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const biasDescriptions = {
  confirmation_bias: "Seeking information that confirms existing beliefs while ignoring contradictory evidence",
  appeal_to_emotion: "Using emotional manipulation instead of logical reasoning",
  false_dichotomy: "Presenting only two options when more alternatives exist",
  hasty_generalization: "Drawing broad conclusions from insufficient evidence",
  ad_hominem: "Attacking the person rather than addressing their argument",
  straw_man: "Misrepresenting an argument to make it easier to attack",
  slippery_slope: "Claiming one action will inevitably lead to extreme consequences",
  circular_reasoning: "Using the conclusion as a premise in the argument",
  appeal_to_authority: "Citing authority instead of providing actual evidence",
  bandwagon_fallacy: "Arguing something is true because many people believe it"
};

export default function BiasDetector({ biases, level, onScoreAdjustment }) {
  const [expandedBias, setExpandedBias] = React.useState(null);

  const severityColor = {
    minor: "bg-yellow-100 text-yellow-700 border-yellow-300",
    moderate: "bg-orange-100 text-orange-700 border-orange-300",
    major: "bg-red-100 text-red-700 border-red-300"
  };

  const levelPenalties = {
    beginner: 0,
    intermediate: 0.25,
    advanced: 0.60,
    expert: 1.00
  };

  const penalty = levelPenalties[level] || 0;
  const totalDeduction = biases.length * penalty * 5; // 5 points per bias at full penalty

  React.useEffect(() => {
    if (biases.length > 0 && penalty > 0) {
      onScoreAdjustment?.(totalDeduction);
    }
  }, [biases.length, penalty]);

  if (biases.length === 0) {
    return (
      <Card className="border-2 border-green-300 bg-green-50">
        <CardContent className="p-4 text-center">
          <p className="text-green-800 font-medium">✓ No cognitive biases detected!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2 border-orange-300 bg-orange-50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-orange-900">
            <AlertTriangle className="w-5 h-5" />
            Cognitive Biases Detected ({biases.length})
          </CardTitle>
          {penalty > 0 && (
            <Badge className="bg-red-600 text-white">
              -{totalDeduction.toFixed(0)} points
            </Badge>
          )}
        </div>
        {penalty === 0 && (
          <p className="text-sm text-orange-700">
            Note: Biases detected for learning purposes (no score penalty in beginner mode)
          </p>
        )}
        {penalty > 0 && (
          <p className="text-sm text-orange-700">
            Score reduced by {(penalty * 100).toFixed(0)}% per bias at {level} level
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        <AnimatePresence>
          {biases.map((bias, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={`${severityColor[bias.severity]} border-2`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="outline" className="capitalize">
                      {bias.bias_type.replace(/_/g, ' ')}
                    </Badge>
                    <Badge className={severityColor[bias.severity]}>
                      {bias.severity}
                    </Badge>
                  </div>

                  <div className="bg-white/60 p-3 rounded border-l-4 border-orange-500 mb-3">
                    <p className="text-sm text-slate-800 italic">
                      "{bias.highlighted_text}"
                    </p>
                  </div>

                  <Accordion type="single" collapsible>
                    <AccordionItem value="explanation" className="border-none">
                      <AccordionTrigger className="text-sm py-2 hover:no-underline">
                        <span className="flex items-center gap-2">
                          <Info className="w-4 h-4" />
                          Learn about this bias
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="text-sm">
                        <div className="space-y-2 pt-2">
                          <p className="text-slate-700">
                            <strong>What is it:</strong> {biasDescriptions[bias.bias_type]}
                          </p>
                          <p className="text-slate-700">
                            <strong>How to fix:</strong> {bias.explanation}
                          </p>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}