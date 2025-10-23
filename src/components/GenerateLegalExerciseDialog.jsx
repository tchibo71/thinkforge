import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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

const API_KEY = "1371d0095106fc1734b24c114cfce53a";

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
        intermediate: 'moderately complex scenarios requiring interpretation of multiple statutes and case precedent',
        advanced: 'complex legal issues with competing interpretations, constitutional questions, and policy considerations',
        expert: 'sophisticated legal problems involving circuit/appellate splits, novel questions of law, and intricate statutory construction'
      };

      const jurisdictionContext = jurisdiction === 'federal'
        ? `CRITICAL: Base this exercise ONLY on US Federal Code, federal statutes, and federal case law. Do NOT include any state law.

Use the legal research API (API Key: ${API_KEY}) to retrieve accurate federal statutes and case law relevant to: ${topic}`
        : `CRITICAL: Base this exercise ONLY on ${state} state law, state statutes, and state case precedent. Do NOT include federal law unless it directly preempts or interacts with state law.

Use the legal research API (API Key: ${API_KEY}) to retrieve accurate ${state} state statutes and case law relevant to: ${topic}`;

      const categoryGuidance = {
        general: jurisdiction === 'federal'
          ? 'Focus on general federal law principles and foundational legal concepts.'
          : `Focus on ${state} state constitutional law, general state statutes, and state administrative procedures.`,
        contracts: jurisdiction === 'federal'
          ? 'Focus on federal contract law, including government contracts (FAR), federal arbitration, and interstate commercial transactions.'
          : `Focus on ${state} state contract law, the Uniform Commercial Code as adopted by ${state}, and state-specific contract requirements.`,
        torts: jurisdiction === 'federal'
          ? 'Focus on federal tort liability including the Federal Tort Claims Act, constitutional torts (Bivens actions), and federal safety standards.'
          : `Focus on ${state} state tort law, state negligence standards, and ${state}-specific liability rules and damages caps.`,
        property: jurisdiction === 'federal'
          ? 'Focus on federal property law including eminent domain (Fifth Amendment Takings), intellectual property (patents, copyrights, trademarks), and federal land disputes.'
          : `Focus on ${state} state property law, state real estate regulations, ${state} landlord-tenant law, and state property rights.`,
        estate: jurisdiction === 'federal'
          ? 'Focus on federal estate and gift taxation (26 U.S.C.), ERISA regulations for retirement plans, and federal fiduciary standards for trusts.'
          : `Focus on ${state} probate code, state inheritance law, state trust regulations, and ${state}-specific estate planning requirements.`,
        business: jurisdiction === 'federal'
          ? 'Focus on federal business law including corporate taxation, securities regulation, business formation under federal tax law, and bankruptcy code.'
          : `Focus on ${state} business entity formation, state corporate law, ${state} business regulations, and state-specific business requirements.`
      };

      const codeReferences = jurisdiction === 'federal'
        ? 'Specific references to relevant sections of US Federal Code (e.g., "42 U.S.C. § 1983", "26 U.S.C. § 2001")'
        : `Specific references to relevant sections of ${state} state code (e.g., "${state} Code § XXX", "${state} Statutes § XXX")`;

      const prompt = `Generate a ${level}-level legal reasoning exercise for aspiring lawyers about: ${topic}

Level Guidance: ${levelGuidance[level]}
Category Focus: ${categoryGuidance[category]}

${jurisdictionContext}

Create a realistic legal scenario that includes:
1. A compelling title
2. Detailed fact pattern (3-5 paragraphs) with specific circumstances that raise legal issues
3. Clear identification of the legal question(s)
4. A thoughtful question that requires legal analysis and argumentation
5. A comprehensive sample answer demonstrating strong legal reasoning using IRAC or similar methodology
6. 4-6 key points that a good legal argument should cover
7. ${codeReferences}

The exercise should teach:
- Statutory interpretation
- Application of law to facts
- Legal reasoning structure
- Issue spotting
- Counterargument analysis
- Legal conclusions

Return as JSON:
{
  "title": "...",
  "content": "... (detailed fact pattern)",
  "question": "...",
  "sample_answer": "... (comprehensive legal analysis)",
  "key_points": ["...", "...", "..."],
  "federal_code_references": ["...", "...", "..."]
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
          }
        }
      });

      await base44.entities.Exercise.create({
        title: generated.title,
        type: 'legal_reasoning',
        level,
        content: generated.content,
        question: generated.question,
        sample_answer: generated.sample_answer,
        key_points: generated.key_points,
        federal_code_references: generated.federal_code_references
      });

      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      onClose();
    } catch (error) {
      console.error("Error generating exercise:", error);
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
          <Button variant="outline" onClick={onClose}>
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