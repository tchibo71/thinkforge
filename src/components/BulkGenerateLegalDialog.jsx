
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Sparkles, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

const API_KEY = "1371d0095106fc1734b24c114cfce53a"; // This should ideally be handled more securely, e.g., via environment variables.

export default function BulkGenerateLegalDialog({ jurisdiction, state, onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLevel, setCurrentLevel] = useState("");
  const [generatedCount, setGeneratedCount] = useState(0);
  const [errors, setErrors] = useState([]);
  const queryClient = useQueryClient();

  const targetCounts = { beginner: 50, intermediate: 60, advanced: 70, expert: 70 };
  const totalTarget = 250;

  const federalLawTopics = [
    // Civil Rights & Constitutional Law
    'Civil Rights Act - 42 U.S.C. § 1983',
    'Americans with Disabilities Act - 42 U.S.C. § 12101',
    'First Amendment - Freedom of Speech',
    'Fourth Amendment - Search and Seizure',
    'Fifth Amendment - Due Process and Takings Clause',
    'Fourteenth Amendment - Equal Protection',
    
    // Torts & Liability
    'Federal Tort Claims Act - 28 U.S.C. § 1346',
    'Federal Aviation Act - Aviation Tort Liability',
    'Federal Employers Liability Act - 45 U.S.C. § 51',
    'Bivens Actions - Constitutional Tort Claims',
    'Product Liability under Federal Safety Standards',
    
    // Contracts & Commercial Law
    'Federal Acquisition Regulation - Government Contracts',
    'Contract Disputes Act - 41 U.S.C. § 7101',
    'Tucker Act - Government Contract Claims - 28 U.S.C. § 1491',
    'Uniform Commercial Code - Federal Applications',
    'Interstate Commerce and Contract Law',
    'Federal Arbitration Act - 9 U.S.C. § 1',
    
    // Property Law
    'Federal Eminent Domain - Fifth Amendment Takings',
    'Federal Land Policy and Management Act',
    'National Environmental Policy Act - Property Rights',
    'Copyright Act - Intellectual Property - 17 U.S.C. § 101',
    'Patent Act - Intellectual Property - 35 U.S.C. § 101',
    'Trademark Law - Lanham Act - 15 U.S.C. § 1051',
    'Federal Water Rights and Disputes',
    'Interstate Property Disputes - Commerce Clause',
    
    // Estate Planning & Trusts
    'Federal Estate Tax - 26 U.S.C. § 2001',
    'Federal Gift Tax - 26 U.S.C. § 2501',
    'Employee Retirement Income Security Act (ERISA) - 29 U.S.C. § 1001',
    'Federal Trust and Fiduciary Standards',
    'Interstate Estate Administration',
    'Federal Banking Regulations for Trust Accounts',
    
    // Business Law & Corporate
    'Securities Act of 1933 - 15 U.S.C. § 77a',
    'Securities Exchange Act of 1934 - 15 U.S.C. § 78a',
    'Sarbanes-Oxley Act - Corporate Governance',
    'Federal Tax Law for Business Entities - 26 U.S.C.',
    'Federal Corporate Taxation - Subchapter C',
    'Partnership Taxation - Subchapter K',
    'Limited Liability Companies - Federal Tax Treatment',
    'S-Corporation Elections - 26 U.S.C. § 1361',
    'Business Bankruptcy - 11 U.S.C. § 101',
    'Federal Trade Commission Act - 15 U.S.C. § 41',
    
    // Labor & Employment
    'Fair Labor Standards Act - 29 U.S.C. § 201',
    'National Labor Relations Act - 29 U.S.C. § 151',
    'Title VII - Employment Discrimination - 42 U.S.C. § 2000e',
    'Age Discrimination in Employment Act - 29 U.S.C. § 621',
    
    // Antitrust & Competition
    'Sherman Antitrust Act - 15 U.S.C. § 1-7',
    'Clayton Act - 15 U.S.C. § 12',
    'Robinson-Patman Act - Price Discrimination',
    
    // Financial & Banking
    'Bank Secrecy Act - 31 U.S.C. § 5311',
    'Dodd-Frank Wall Street Reform Act',
    'Federal Reserve Act - Banking Regulation',
    
    // Criminal & Procedural
    'Racketeer Influenced and Corrupt Organizations Act - 18 U.S.C. § 1961',
    'Computer Fraud and Abuse Act - 18 U.S.C. § 1030',
    'Federal Rules of Evidence',
    'Federal Rules of Civil Procedure',
    
    // Administrative & Regulatory
    'Administrative Procedure Act - 5 U.S.C. § 551',
    'Freedom of Information Act - 5 U.S.C. § 552',
    'Clean Air Act - 42 U.S.C. § 7401',
    'Endangered Species Act - 16 U.S.C. § 1531',
    
    // Immigration & Elections
    'Immigration and Nationality Act - 8 U.S.C. § 1101',
    'Federal Election Campaign Act - 52 U.S.C. § 30101',
    
    // Other Important Federal Areas
    'False Claims Act - 31 U.S.C. § 3729',
    'Commerce Clause - Article I, Section 8'
  ];

  const stateLawTopics = [
    'State Constitutional Law and Civil Rights',
    'State Contract Formation and Enforcement',
    'State Sales and Commercial Transactions (UCC)',
    'State Tort Law and Negligence Standards',
    'State Personal Injury and Damages',
    'State Product Liability Standards',
    'State Real Property and Land Use',
    'State Landlord-Tenant Law',
    'State Property Rights and Easements',
    'State Probate and Estate Administration',
    'State Wills and Trusts',
    'State Inheritance and Succession',
    'State Business Entity Formation (LLC, Corp)',
    'State Corporate Governance',
    'State Business Contracts and Transactions',
    'State Employment Law',
    'State Worker Rights and Protections',
    'State Family Law and Divorce',
    'State Child Custody and Support',
    'State Criminal Law and Procedures',
    'State DUI and Traffic Violations',
    'State Consumer Protection Laws',
    'State Insurance Regulations',
    'State Professional Licensing',
    'State Environmental Regulations',
    'State Water Rights',
    'State Building Codes and Zoning',
    'State Homeowners Association Law',
    'State Mechanics Liens',
    'State Bankruptcy Exemptions', // Note: Bankruptcy is federal, but states define exemptions.
    'State Tax Law and Assessment',
    'State Administrative Procedures',
    'State Agency Regulations',
    'State Health and Safety Codes',
    'State Education Law',
    'State Non-Compete Agreements',
    'State Trade Secrets Protection',
    'State Partnership Law',
    'State Shareholder Rights',
    'State Securities Regulations'
  ];

  const topics = jurisdiction === 'federal' ? federalLawTopics : stateLawTopics;

  const generateExercises = async () => {
    setIsGenerating(true);
    setProgress(0);
    setGeneratedCount(0);
    setErrors([]);
    let totalGenerated = 0;

    try {
      for (const [level, count] of Object.entries(targetCounts)) {
        setCurrentLevel(level);
        
        const levelGuidance = {
          beginner: 'straightforward application of clear statutes with simple fact patterns and obvious legal issues',
          intermediate: 'moderately complex scenarios requiring interpretation of multiple statutes, some case precedent, and consideration of competing arguments',
          advanced: 'complex legal issues with competing interpretations, constitutional questions, policy considerations, and intricate statutory construction',
          expert: 'sophisticated legal problems involving circuit/appellate splits, novel questions of law, conflicts between statutes, and cutting-edge legal theory'
        };

        const batches = Math.ceil(count / 5);
        
        for (let batch = 0; batch < batches; batch++) {
          const batchSize = Math.min(5, count - (batch * 5));
          // Ensure we don't go out of bounds if batchSize is 0 due to count being less than 5
          const currentBatchTopics = topics.slice(batch * batchSize, (batch * batchSize) + batchSize);
          if (currentBatchTopics.length === 0) continue; // Skip if no topics for this batch

          try {
            const jurisdictionContext = jurisdiction === 'federal'
              ? `CRITICAL REQUIREMENTS:
- Base ALL exercises ONLY on US Federal Code, federal statutes, and federal case law
- Do NOT include any state law
- Include specific federal code citations (e.g., "42 U.S.C. § 1983")
- Use the legal research API (API Key: ${API_KEY}) for accurate federal statutes and cases`
              : `CRITICAL REQUIREMENTS:
- Base ALL exercises ONLY on ${state} state law, state statutes, and state case precedent
- Do NOT include federal law unless it directly preempts or interacts with state law (e.g., federal preemption in environmental law)
- Include specific ${state} state code citations
- Use the legal research API (API Key: ${API_KEY}) for accurate ${state} statutes and cases`;

            const coverageNote = jurisdiction === 'federal'
              ? 'contracts, torts, property, estate planning, business law, etc.'
              : `${state} state law across contracts, torts, property, estate planning, business formation, family law, criminal procedure, etc.`;

            const prompt = `Generate ${batchSize} distinct ${level}-level legal reasoning exercises for aspiring lawyers.

Level Guidance: ${levelGuidance[level]}

${jurisdictionContext}

Cover diverse practice areas: ${coverageNote}

Topics to cover: ${currentBatchTopics.join('; ')}

For each exercise create:
1. A compelling, specific title referencing the legal area
2. Detailed fact pattern (3-5 paragraphs) with realistic circumstances that raise legal issues
3. Clear legal question requiring analysis and argumentation
4. Comprehensive sample answer using IRAC methodology (Issue, Rule, Application, Conclusion)
5. 4-6 key points that demonstrate strong legal reasoning
6. Specific references to relevant ${jurisdiction === 'federal' ? 'US Federal Code' : `${state} state code`} sections

Make each exercise unique, realistic, and focused on developing legal analysis skills appropriate for the ${level} level.

Return as a JSON array:
[
  {
    "title": "...",
    "content": "... (fact pattern)",
    "question": "...",
    "sample_answer": "... (IRAC analysis)",
    "key_points": ["...", "..."],
    "federal_code_references": ["...", "..."]
  }
]`;

            const generated = await base44.integrations.Core.InvokeLLM({
              prompt,
              add_context_from_internet: true, // Enable internet search for legal research API
              response_json_schema: {
                type: "object",
                properties: {
                  exercises: {
                    type: "array",
                    items: {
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
                        // This key will store either federal or state references based on prompt
                        federal_code_references: {
                          type: "array",
                          items: { type: "string" }
                        }
                      },
                      required: ["title", "content", "question", "sample_answer", "key_points", "federal_code_references"]
                    }
                  }
                },
                required: ["exercises"]
              }
            });

            const exercises = generated.exercises || []; // Ensure it's always an array
            
            for (const exercise of exercises) {
              await base44.entities.Exercise.create({
                title: exercise.title,
                type: 'legal_reasoning',
                level,
                content: exercise.content,
                question: exercise.question,
                sample_answer: exercise.sample_answer,
                key_points: exercise.key_points,
                federal_code_references: exercise.federal_code_references // Using this field for state codes too
              });
              
              totalGenerated++;
              setGeneratedCount(totalGenerated);
              setProgress((totalGenerated / totalTarget) * 100);
            }

            await new Promise(resolve => setTimeout(resolve, 1000));

          } catch (error) {
            console.error(`Error generating batch for ${level}:`, error);
            setErrors(prev => [...prev, `Failed to generate some ${level} exercises: ${error.message || error}`]);
          }
        }
      }

      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      onClose();
      
    } catch (error) {
      console.error("Error in bulk generation:", error);
      setErrors(prev => [...prev, `Critical error in generation process: ${error.message || error}`]);
    }
    
    setIsGenerating(false);
  };

  return (
    <Dialog open={true} onOpenChange={!isGenerating ? onClose : undefined}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="w-6 h-6 text-amber-600" />
            Bulk Generate Legal Exercises
          </DialogTitle>
          <DialogDescription>
            This will generate approximately 250 comprehensive legal reasoning exercises based on {jurisdiction === 'federal' ? 'US Federal Code' : `${state} state law`} across all difficulty levels.
            This may take several minutes.
          </DialogDescription>
        </DialogHeader>

        {!isGenerating ? (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-6 rounded-lg border border-amber-200">
              <h3 className="font-semibold text-lg mb-4">Generation Plan:</h3>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(targetCounts).map(([level, count]) => (
                  <div key={level} className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <span className="capitalize font-medium">{level}</span>
                    <span className="text-amber-700 font-bold">{count} exercises</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-amber-200">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Total:</span>
                  <span className="text-2xl font-bold text-amber-700">{totalTarget} exercises</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-amber-200">
                <p className="text-sm text-slate-600">
                  <strong>Coverage includes:</strong> {jurisdiction === 'federal' ? 'Contracts, Torts, Property Law, Estate Planning, Business Formation & Taxation, Securities, Employment Law, Constitutional Law, and more' : `${state} state law across contracts, torts, property, estate planning, business formation, family law, criminal procedure, etc.`}
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  <strong>Jurisdiction:</strong> <span className="capitalize">{jurisdiction}</span> {jurisdiction === 'state' && `(${state})`}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={generateExercises}
                className="flex-1 bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Start Generation
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 py-4">
            <div className="text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-16 h-16 mx-auto mb-4"
              >
                <Sparkles className="w-16 h-16 text-amber-600" />
              </motion.div>
              <h3 className="text-xl font-semibold mb-2">
                Generating {currentLevel} level exercises...
              </h3>
              <p className="text-slate-600">
                {generatedCount} of {totalTarget} exercises created
              </p>
            </div>

            <div className="space-y-2">
              <Progress value={progress} className="h-3" />
              <p className="text-sm text-center text-slate-600">
                {Math.round(progress)}% complete
              </p>
            </div>

            {errors.length > 0 && (
              <div className="space-y-2">
                {errors.map((error, i) => (
                  <div key={i} className="flex items-start gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-sm text-slate-500 text-center">
              Please don't close this window. This process may take 5-10 minutes.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
