import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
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

export default function BulkGenerateLegalDialog({ jurisdiction, state, onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLevel, setCurrentLevel] = useState("");
  const [generatedCount, setGeneratedCount] = useState(0);
  const [errors, setErrors] = useState([]);
  const queryClient = useQueryClient();

  const targetCounts = { beginner: 15, intermediate: 20, advanced: 20, expert: 15 };
  const totalTarget = 70;

  const topicsByCategory = jurisdiction === 'federal' ? {
    contracts: ['Government contract disputes', 'Federal arbitration agreements', 'Interstate commerce contracts'],
    torts: ['Federal Tort Claims Act scenarios', 'Constitutional tort claims', 'Product liability under federal standards'],
    property: ['Eminent domain takings', 'Copyright infringement', 'Patent disputes'],
    estate: ['Federal estate tax planning', 'ERISA retirement plan disputes', 'Gift tax scenarios'],
    business: ['Securities fraud claims', 'Corporate tax planning', 'Federal bankruptcy proceedings']
  } : {
    contracts: [`${state} contract formation`, `${state} breach of contract`, `${state} UCC sales disputes`],
    torts: [`${state} negligence claims`, `${state} personal injury`, `${state} product liability`],
    property: [`${state} real estate disputes`, `${state} landlord-tenant`, `${state} property rights`],
    estate: [`${state} probate matters`, `${state} will contests`, `${state} trust administration`],
    business: [`${state} LLC formation`, `${state} corporate governance`, `${state} business contracts`]
  };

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
          beginner: 'straightforward application with simple facts',
          intermediate: 'moderate complexity requiring deeper analysis',
          advanced: 'complex issues with competing interpretations',
          expert: 'sophisticated problems with novel legal questions'
        };

        const batches = Math.ceil(count / 5);
        
        for (let batch = 0; batch < batches; batch++) {
          const batchSize = Math.min(5, count - (batch * 5));

          try {
            const categories = Object.keys(topicsByCategory);
            const selectedTopics = [];
            for (let i = 0; i < batchSize; i++) {
              const category = categories[i % categories.length];
              const topics = topicsByCategory[category];
              selectedTopics.push(topics[Math.floor(Math.random() * topics.length)]);
            }

            const jurisdictionFocus = jurisdiction === 'federal'
              ? `Focus ONLY on US Federal Code. Include citations like "42 U.S.C. § 1983" or "26 U.S.C. § 2001".`
              : `Focus ONLY on ${state} state law. Include citations like "${state} Code § XXX".`;

            const prompt = `Generate ${batchSize} distinct ${level}-level legal reasoning exercises.

Level: ${levelGuidance[level]}
Jurisdiction: ${jurisdiction === 'federal' ? 'US Federal Law' : `${state} State Law`}

${jurisdictionFocus}

Topics: ${selectedTopics.join('; ')}

For EACH exercise create:
1. Title: Specific legal issue
2. Content: 3-paragraph fact pattern with names, dates, amounts
3. Question: What legal analysis is needed?
4. Sample Answer: IRAC format with statute citations
5. Key Points: 4-6 points for strong analysis
6. Code References: 3-5 specific statute citations

Return as JSON array:
{
  "exercises": [
    {
      "title": "string",
      "content": "string",
      "question": "string",
      "sample_answer": "string",
      "key_points": ["string"],
      "federal_code_references": ["string"]
    }
  ]
}`;

            const generated = await base44.integrations.Core.InvokeLLM({
              prompt,
              add_context_from_internet: true,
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
                        key_points: { type: "array", items: { type: "string" } },
                        federal_code_references: { type: "array", items: { type: "string" } }
                      }
                    }
                  }
                }
              }
            });

            const exercises = generated.exercises || [];
            
            for (const exercise of exercises) {
              await base44.entities.Exercise.create({
                title: exercise.title,
                type: 'legal_reasoning',
                level,
                content: exercise.content,
                question: exercise.question,
                sample_answer: exercise.sample_answer,
                key_points: exercise.key_points || [],
                federal_code_references: exercise.federal_code_references || []
              });
              
              totalGenerated++;
              setGeneratedCount(totalGenerated);
              setProgress((totalGenerated / totalTarget) * 100);
            }

            await new Promise(resolve => setTimeout(resolve, 1500));

          } catch (error) {
            console.error(`Error generating batch for ${level}:`, error);
            setErrors(prev => [...prev, `Failed batch for ${level}: ${error.message}`]);
          }
        }
      }

      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      await new Promise(resolve => setTimeout(resolve, 1000));
      onClose();
      
    } catch (error) {
      console.error("Error in bulk generation:", error);
      setErrors(prev => [...prev, `Critical error: ${error.message}`]);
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
            Generate {totalTarget} exercises based on {jurisdiction === 'federal' ? 'US Federal Law' : `${state} state law`}. This will take 3-5 minutes.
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
                  <strong>Jurisdiction:</strong> {jurisdiction === 'federal' ? 'US Federal Code' : `${state} State Law`}
                </p>
                <p className="text-sm text-slate-600 mt-1">
                  <strong>Coverage:</strong> Contracts, Torts, Property, Estate Planning, Business Law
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
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {errors.map((error, i) => (
                  <div key={i} className="flex items-start gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-sm text-slate-500 text-center">
              Please wait. This process takes 3-5 minutes.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}