import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function GenerateLegalExerciseDialog({ level, jurisdiction, state, onClose }) {
  const [topic, setTopic] = useState("");
  const [category, setCategory] = useState("general");
  const [isGenerating, setIsGenerating] = useState(false);
  const queryClient = useQueryClient();

  const categoryExamples = {
    general: jurisdiction === 'federal' 
      ? "Civil Rights, Constitutional Law, Administrative Law"
      : "State Constitutional Law, General State Statutes, State Administrative Procedures",
    contracts: jurisdiction === 'federal'
      ? "Government Contracts, Federal Arbitration, Interstate Commerce"
      : "State Contract Law, UCC as Adopted by State, State-Specific Contract Requirements",
    torts: jurisdiction === 'federal'
      ? "Federal Tort Claims Act, Constitutional Torts, Product Liability"
      : "State Tort Law, State Negligence Standards, State-Specific Liability Rules",
    property: jurisdiction === 'federal'
      ? "Eminent Domain, Intellectual Property, Federal Land Disputes"
      : "State Property Law, State Real Estate Regulations, State Landlord-Tenant Law",
    estate: jurisdiction === 'federal'
      ? "Federal Estate Tax, Gift Tax, ERISA, Trust Administration"
      : "State Probate Code, State Inheritance Law, State Trust Regulations",
    business: jurisdiction === 'federal'
      ? "Corporate Formation, Securities Law, Business Taxation, Bankruptcy"
      : "State Business Entity Formation, State Corporate Law, State Business Regulations"
  };

  const generateExercise = async () => {
    if (!topic.trim()) return;

    setIsGenerating(true);
    try {
      const levelGuidance = {
        beginner: 'straightforward application of clear statutes with simple fact patterns',
        intermediate: 'moderately complex scenarios requiring interpretation of multiple statutes',
        advanced: 'complex legal issues with competing interpretations and constitutional questions',
        expert: 'sophisticated legal problems involving novel questions of law and intricate analysis'
      };

      const jurisdictionFocus = jurisdiction === 'federal'
        ? `Focus ONLY on US Federal Code and federal statutes. Include specific citations like "42 U.S.C. § 1983" or "26 U.S.C. § 2001". Reference actual federal statutes and landmark Supreme Court cases.`
        : `Focus ONLY on ${state} state law and state statutes. Include specific citations like "${state} Code § XXX" or "${state} Statutes § XXX". Reference actual ${state} state statutes and state court cases.`;

      const prompt = `You are a law professor creating a legal reasoning exercise about: ${topic}

Level: ${level} (${levelGuidance[level]})
Jurisdiction: ${jurisdiction === 'federal' ? 'US Federal Law' : `${state} State Law`}

${jurisdictionFocus}

Create a realistic legal scenario with:

1. **Title**: Clear, specific title about the legal issue
2. **Fact Pattern** (3-4 paragraphs): Detailed scenario with:
   - Specific parties involved (use realistic names)
   - Clear timeline of events
   - Relevant facts that raise legal issues
   - Realistic details (amounts, dates, locations)

3. **Legal Question**: What must the student analyze or determine?

4. **Sample Answer**: Demonstrate IRAC methodology:
   - Issue: What is the legal question?
   - Rule: What law applies? (cite specific statutes)
   - Application: How does the law apply to these facts?
   - Conclusion: What is the legal outcome?

5. **Key Points** (4-6 points): What should a strong answer include?

6. **Code References** (3-5 citations): Specific statute or case citations

Return ONLY valid JSON (no markdown):
{
  "title": "string",
  "content": "string",
  "question": "string", 
  "sample_answer": "string",
  "key_points": ["string"],
  "federal_code_references": ["string"]
}`;

      const generated = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            content: { type: "string" },
            question: { type: "string" },
            sample_answer: { type: "string" },
            key_points: { 
              type: "array",
              items: { type: "string" }
            },
            federal_code_references: {
              type: "array",
              items: { type: "string" }
            }
          },
          required: ["title", "content", "question", "sample_answer", "key_points", "federal_code_references"]
        }
      });

      await base44.entities.Exercise.create({
        title: generated.title,
        type: 'legal_reasoning',
        level,
        content: generated.content,
        question: generated.question,
        sample_answer: generated.sample_answer,
        key_points: generated.key_points || [],
        federal_code_references: generated.federal_code_references || []
      });

      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      onClose();
    } catch (error) {
      console.error("Error generating exercise:", error);
      alert(`Failed to generate exercise: ${error.message || 'Unknown error'}. Please try again.`);
    }
    setIsGenerating(false);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Generate Legal Exercise
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="category">Practice Area</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="mt-2">
                <SelectValue placeholder="Select practice area" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">{jurisdiction === 'federal' ? 'General Federal Law' : 'General State Law'}</SelectItem>
                <SelectItem value="contracts">Contracts & Commercial Law</SelectItem>
                <SelectItem value="torts">Torts & Liability</SelectItem>
                <SelectItem value="property">Property & IP Law</SelectItem>
                <SelectItem value="estate">Estate Planning & Trusts</SelectItem>
                <SelectItem value="business">Business Law & Formation</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="topic">Specific Topic</Label>
            <Input
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={`e.g., ${categoryExamples[category]}`}
              className="mt-2"
            />
            <p className="text-xs text-slate-500 mt-1">
              {jurisdiction === 'federal' 
                ? 'Enter a specific federal law topic within the selected practice area'
                : `Enter a specific ${state} law topic within the selected practice area`}
            </p>
          </div>

          <div className="text-sm text-slate-600 bg-amber-50 p-3 rounded-lg border border-amber-200">
            <p className="font-medium mb-1">Exercise Details:</p>
            <p>• Type: Legal Reasoning</p>
            <p>• Level: {level}</p>
            <p>• Area: {category === 'general' ? (jurisdiction === 'federal' ? 'General Federal Law' : 'General State Law') : 
                        category === 'contracts' ? 'Contracts & Commercial' :
                        category === 'torts' ? 'Torts & Liability' :
                        category === 'property' ? 'Property & IP' :
                        category === 'estate' ? 'Estate Planning' : 'Business Law'}</p>
            <p>• Based on: {jurisdiction === 'federal' ? 'US Federal Code' : `${state} State Law`}</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isGenerating}>
            Cancel
          </Button>
          <Button 
            onClick={generateExercise}
            disabled={isGenerating || !topic.trim()}
            className="bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Exercise
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}