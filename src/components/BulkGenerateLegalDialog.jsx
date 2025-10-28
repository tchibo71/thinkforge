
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
import { Sparkles, AlertCircle } from "lucide-react";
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

  const topics = [
    'Contract disputes', 'Negligence claims', 'Property rights',
    'Estate planning', 'Business formation', 'Employment law',
    'Personal injury', 'Real estate transactions', 'Liability issues',
    'Civil procedure', 'Evidence rules', 'Constitutional rights'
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
        
        const batches = Math.ceil(count / 3);
        
        for (let batch = 0; batch < batches; batch++) {
          const batchSize = Math.min(3, count - (batch * 3));
          const batchTopics = topics.slice(batch * batchSize, (batch + 1) * batchSize);

          try {
            const jurisdictionContext = jurisdiction === 'federal'
              ? 'US Federal law'
              : `${state} state law`;

            const prompt = `Generate ${batchSize} ${level}-level legal reasoning exercises.

Context: ${jurisdictionContext}
Topics: ${batchTopics.join(', ')}

CRITICAL CONTENT SAFETY RULES FOR LEGAL EXERCISES:
1. Focus on ANALYZING and UNDERSTANDING law, NOT circumventing or breaking it
2. Acceptable legal scenarios:
   - Contract disputes, tort claims, property rights
   - Constitutional law questions
   - Business and employment law
   - Estate planning and probate
   - Civil litigation and procedure
   - Legal interpretation and statutory analysis
   
3. DO NOT create exercises about:
   - How to commit crimes without detection
   - How to evade law enforcement or hide illegal activity
   - Planning or executing illegal schemes
   - Exploiting legal loopholes for illegal purposes
   - Money laundering, fraud schemes, or financial crimes

4. If involving criminal law, frame from perspective of:
   - Legal analysis of elements and defenses
   - Constitutional protections
   - Prosecutorial/defense considerations within legal bounds
   - NOT as instructions for criminal activity

For each exercise create:
1. Title
2. Fact pattern (2-3 paragraphs)
3. Legal question
4. Sample answer (IRAC format)
5. Key points (3-4 items)
6. Legal references (2-3 citations)

Return as JSON:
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
              if (exercise.title && exercise.content && exercise.question) {
                await base44.entities.Exercise.create({
                  title: exercise.title,
                  type: 'legal_reasoning',
                  level,
                  content: exercise.content,
                  question: exercise.question,
                  sample_answer: exercise.sample_answer || '',
                  key_points: exercise.key_points || [],
                  federal_code_references: exercise.federal_code_references || []
                });
                
                totalGenerated++;
                setGeneratedCount(totalGenerated);
                setProgress((totalGenerated / totalTarget) * 100);
              }
            }

            await new Promise(resolve => setTimeout(resolve, 1000));

          } catch (error) {
            console.error(`Error in batch for ${level}:`, error);
            setErrors(prev => [...prev, `Skipped some ${level} exercises`]);
          }
        }
      }

      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      await new Promise(resolve => setTimeout(resolve, 1000));
      onClose();
      
    } catch (error) {
      console.error("Bulk generation error:", error);
      setErrors(prev => [...prev, "Generation stopped due to error"]);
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
            Generate {totalTarget} exercises for {jurisdiction === 'federal' ? 'US Federal Law' : `${state} state law`}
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
                    <span className="text-amber-700 font-bold">{count}</span>
                  </div>
                ))}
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
                Generating {currentLevel} level...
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
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
