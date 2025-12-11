import React, { useState, createContext, useContext } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Smile, Briefcase, Target, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const PERSONALITIES = {
  friendly_coach: {
    name: "Friendly Coach",
    icon: Smile,
    description: "Encouraging and supportive guidance",
    templates: {
      explain_classification: "Great question! This is categorized as {bucket} because {reason}. You're doing awesome! 😊",
      suggest_relationship: "I noticed {from} might connect to {to}. What do you think about adding a '{type}' relationship here?",
      pattern_found: "Exciting discovery! I found a {pattern} pattern that could really help your system. Here's why it matters...",
      optimization_tip: "Here's a friendly tip: try adjusting {variable} to see how it improves your {objective}!"
    }
  },
  formal_professor: {
    name: "Formal Professor",
    icon: Briefcase,
    description: "Academic and precise explanations",
    templates: {
      explain_classification: "Classification rationale: The entity '{fact}' is categorized as {bucket} due to {reason}.",
      suggest_relationship: "Analysis indicates a potential {type} relationship between nodes {from} and {to}. Consider incorporating this connection.",
      pattern_found: "Pattern detected: {pattern}. This structural characteristic suggests {implication}. Further examination recommended.",
      optimization_tip: "Optimization analysis: Modifying {variable} presents an opportunity to enhance {objective} metrics."
    }
  },
  strict_analyst: {
    name: "Strict Analyst",
    icon: Target,
    description: "Data-driven and direct feedback",
    templates: {
      explain_classification: "{bucket}. Confidence: {confidence}%. Rationale: {reason}. No further justification needed.",
      suggest_relationship: "{from} → {to}: {type} relationship. Accept or reject.",
      pattern_found: "{pattern} detected. Impact score: {score}. Action required: {action}.",
      optimization_tip: "Variable {variable} modification required. Expected improvement: {improvement}%. Execute optimization."
    }
  },
  custom: {
    name: "Custom",
    icon: Sparkles,
    description: "User-defined tone",
    templates: {
      explain_classification: "{reason}",
      suggest_relationship: "{from} → {to} ({type})",
      pattern_found: "{pattern}: {description}",
      optimization_tip: "{variable} → {objective}"
    }
  }
};

const ToneContext = createContext();

export const useTone = () => useContext(ToneContext);

export function ToneProvider({ children }) {
  const [activeTone, setActiveTone] = useState("friendly_coach");

  const formatMessage = (messageType, variables) => {
    const personality = PERSONALITIES[activeTone];
    let template = personality.templates[messageType] || variables.fallback || "";
    
    Object.keys(variables).forEach(key => {
      template = template.replace(new RegExp(`{${key}}`, 'g'), variables[key]);
    });
    
    return template;
  };

  return (
    <ToneContext.Provider value={{ activeTone, setActiveTone, formatMessage, personalities: PERSONALITIES }}>
      {children}
    </ToneContext.Provider>
  );
}

export default function ToneSelector() {
  const { activeTone, setActiveTone, personalities } = useTone();
  const personality = personalities[activeTone];
  const Icon = personality.icon;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Icon className="w-4 h-4" />
          Tutor Personality
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Select value={activeTone} onValueChange={setActiveTone}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.keys(personalities).map(key => {
              const pers = personalities[key];
              const PersIcon = pers.icon;
              return (
                <SelectItem key={key} value={key}>
                  <div className="flex items-center gap-2">
                    <PersIcon className="w-4 h-4" />
                    {pers.name}
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <p className="text-xs text-slate-600">{personality.description}</p>
        <Badge variant="outline" className="text-xs">Session-level setting</Badge>
      </CardContent>
    </Card>
  );
}