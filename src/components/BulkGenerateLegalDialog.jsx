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

export default function BulkGenerateLegalDialog({ onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLevel, setCurrentLevel] = useState("");
  const [generatedCount, setGeneratedCount] = useState(0);
  const [errors, setErrors] = useState([]);
  const queryClient = useQueryClient();

  const targetCounts = { beginner: 50, intermediate: 60, advanced: 70, expert: 70 };
  const totalTarget = 250;

  const federalLawTopics = [
    'Civil Rights Act - 42 U.S.C. § 1983',
    'Americans with Disabilities Act - 42 U.S.C. § 12101',
    'Fair Labor Standards Act - 29 U.S.C. § 201',
    'Sherman Antitrust Act - 15 U.S.C. § 1-7',
    'Securities Act of 1933 - 15 U.S.C. § 77a',
    'Clean Air Act - 42 U.S.C. § 7401',
    'Endangered Species Act - 16 U.S.C. § 1531',
    'Freedom of Information Act - 5 U.S.C. § 552',
    'Federal Tort Claims Act - 28 U.S.C. § 1346',
    'Racketeer Influenced and Corrupt Organizations Act - 18 U.S.C. § 1961',
    'Computer Fraud and Abuse Act - 18 U.S.C. § 1030',
    'Federal Election Campaign Act - 52 U.S.C. § 30101',
    'Immigration and Nationality Act - 8 U.S.C. § 1101',
    'Bankruptcy Code - 11 U.S.C. § 101',
    'Copyright Act - 17 U.S.C. § 101',
    'Patent Act - 35 U.S.C. § 101',
    'Federal Rules of Evidence',
    'Federal Rules of Civil Procedure',
    'Administrative Procedure Act - 5 U.S.C. § 551',
    'False Claims Act - 31 U.S.C. § 3729',
    'First Amendment - Freedom of Speech',
    'Fourth Amendment - Search and Seizure',
    'Fifth Amendment - Due Process',
    'Fourteenth Amendment - Equal Protection',
    'Commerce Clause - Article I, Section 8'
  ];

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
          beginner: 'straightforward application of clear federal statutes with simple fact patterns and obvious legal issues',
          intermediate: 'moderately complex scenarios requiring interpretation of multiple statutes, some case precedent, and consideration of competing arguments',
          advanced: 'complex legal issues with competing interpretations, constitutional questions, policy considerations, and intricate statutory construction',
          expert: 'sophisticated legal problems involving circuit splits, novel questions of law, conflicts between federal statutes, and cutting-edge legal theory'
        };

        const batches = Math.ceil(count / 5);
        
        for (let batch = 0; batch < batches; batch++) {
          const batchSize = Math.min(5, count - (batch * 5));
          const batchTopics = federalLawTopics.slice(batch * batchSize, (batch + 1) * batchSize);

          try {
            const prompt = `Generate ${batchSize} distinct ${level}-level legal reasoning exercises for aspiring lawyers.

Level Guidance: ${levelGuidance[level]}

CRITICAL REQUIREMENTS:
- Base ALL exercises ONLY on US Federal Code, federal statutes, and federal case law
- Do NOT include any state law
- Include specific federal code citations (e.g., "42 U.S.C. § 1983")

Topics to cover: ${batchTopics.join('; ')}

For each exercise create:
1. A compelling, specific title referencing the federal law area
2. Detailed fact pattern (3-5 paragraphs) with realistic circumstances that raise federal legal issues
3. Clear legal question requiring analysis and argumentation
4. Comprehensive sample answer using IRAC methodology (Issue, Rule, Application, Conclusion)
5. 4-6 key points that demonstrate strong legal reasoning
6. Specific references to relevant US Federal Code sections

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
                        federal_code_references: {
                          type: "array",
                          items: { type: "string" }
                        }
                      }
                    }
                  }
                }
              }
            });

            const exercises = generated.exercises || [generated];
            
            for (const exercise of exercises) {
              await base44.entities.Exercise.create({
                title: exercise.title,
                type: 'legal_reasoning',
                level,
                content: exercise.content,
                question: exercise.question,
                sample_answer: exercise.sample_answer,
                key_points: exercise.key_points,
                federal_code_references: exercise.federal_code_references
              });
              
              totalGenerated++;
              setGeneratedCount(totalGenerated);
              setProgress((totalGenerated / totalTarget) * 100);
            }

            await new Promise(resolve => setTimeout(resolve, 1000));

          } catch (error) {
            console.error(`Error generating batch for ${level}:`, error);
            setErrors(prev => [...prev, `Failed to generate some ${level} exercises`]);
          }
        }
      }

      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      onClose();
      
    } catch (error) {
      console.error("Error in bulk generation:", error);
      setErrors(prev => [...prev, "Critical error in generation process"]);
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
            This will generate approximately 250 legal reasoning exercises based on US Federal Code across all difficulty levels.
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