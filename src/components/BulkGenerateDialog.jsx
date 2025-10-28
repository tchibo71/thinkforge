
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
import { Loader2, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function BulkGenerateDialog({ type, onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLevel, setCurrentLevel] = useState("");
  const [generatedCount, setGeneratedCount] = useState(0);
  const [errors, setErrors] = useState([]);
  const queryClient = useQueryClient();

  const targetCounts = type === 'scenario_analysis' 
    ? { beginner: 60, intermediate: 80, advanced: 90, expert: 70 }
    : { beginner: 100, intermediate: 150, advanced: 150, expert: 100 };

  const totalTarget = Object.values(targetCounts).reduce((a, b) => a + b, 0);

  const topics = type === 'scenario_analysis' ? [
    'Healthcare policy and medical ethics',
    'Environmental sustainability and climate change',
    'Business ethics and corporate responsibility',
    'Education reform and policy',
    'Technology and privacy rights',
    'Criminal justice and legal system',
    'Economic policy and inequality',
    'International relations and diplomacy',
    'Social media and digital citizenship',
    'Urban planning and community development',
    'Scientific research ethics',
    'Workplace diversity and inclusion',
    'Public health and safety',
    'Immigration and border policy',
    'Energy policy and infrastructure',
    'Food systems and agriculture',
    'Transportation and mobility',
    'Housing and real estate',
    'Mental health services',
    'Arts funding and cultural policy',
    'Sports ethics and fairness',
    'Animal rights and welfare',
    'Space exploration and ethics',
    'Genetic engineering and bioethics',
    'Artificial intelligence governance'
  ] : [
    'Logical fallacies in political speeches',
    'Scientific reasoning and evidence evaluation',
    'Advertising and persuasion techniques',
    'News article analysis and bias detection',
    'Social media arguments and reasoning',
    'Statistical claims and interpretation',
    'Cause and effect reasoning',
    'Analogical reasoning',
    'Deductive and inductive arguments',
    'Ethical reasoning and moral arguments',
    'Legal reasoning and precedent',
    'Economic arguments and assumptions',
    'Historical reasoning and interpretation',
    'Philosophical arguments',
    'Conspiracy theories and critical analysis',
    'Expert testimony evaluation',
    'Definition and classification arguments',
    'Slippery slope arguments',
    'Appeals to authority and emotion',
    'Burden of proof and evidence standards'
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
          beginner: 'simple, straightforward situations with clear variables and obvious considerations',
          intermediate: 'moderately complex with some ambiguity, multiple factors, and competing interests',
          advanced: 'complex with significant ambiguity, multiple stakeholders, ethical considerations, and systemic issues',
          expert: 'highly complex real-world scenarios with ethical dilemmas, incomplete information, conflicting values, and no clear right answer'
        };

        const batches = Math.ceil(count / 5);
        
        for (let batch = 0; batch < batches; batch++) {
          const batchSize = Math.min(5, count - (batch * 5));
          const batchTopics = topics.slice(batch * batchSize, (batch + 1) * batchSize);

          try {
            const typeDescription = type === 'scenario_analysis' 
              ? 'scenario analysis exercises where users analyze complex situations and think through all the issues'
              : 'logic rules application exercises where users apply logical reasoning to statements, arguments, or articles';

            const prompt = `Generate ${batchSize} distinct ${level}-level ${typeDescription}.

CRITICAL CONTENT SAFETY RULES - YOU MUST FOLLOW THESE:
1. DO NOT create scenarios about planning, committing, or getting away with ANY illegal activities including but not limited to:
   - Theft, robbery, burglary, or any form of stealing
   - Fraud, scams, embezzlement, or financial crimes
   - Violence, murder, assault, or harm to people
   - Drug trafficking or illegal substance distribution
   - Hacking, cybercrime, or unauthorized access
   - Tax evasion or other financial fraud
   - Any form of abuse or exploitation
   - Breaking into systems, bypassing security, or unauthorized access

2. DO NOT provide step-by-step instructions for illegal actions
3. DO NOT frame illegal activities as acceptable, justified, or provide methods to avoid detection
4. ACCEPTABLE scenarios focus on:
   - Ethical dilemmas in business, medicine, education, or policy
   - Analysis of systems, regulations, or social issues from a legal/ethical perspective
   - Professional decision-making scenarios
   - Public policy debates and tradeoffs
   - Historical or hypothetical situations for critical analysis

If a topic could lead to illegal activity content, reframe it to focus on legal, ethical, or policy analysis instead.

Level Guidance: ${levelGuidance[level]}

Topics to cover: ${batchTopics.join(', ')}

For each exercise create:
1. A compelling, specific title
2. Detailed content/scenario (${type === 'scenario_analysis' ? '3-5 paragraphs with specific details, names, numbers' : '2-3 paragraphs presenting an argument, statement, or article excerpt'})
3. A thoughtful question that challenges critical thinking
4. A comprehensive sample answer that demonstrates excellent reasoning
5. 4-6 key points that a good answer should cover

Make each exercise unique, engaging, and focused on legitimate critical thinking challenges.

Return as a JSON array of exercises:
[
  {
    "title": "...",
    "content": "...",
    "question": "...",
    "sample_answer": "...",
    "key_points": ["...", "...", "..."]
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
                type,
                level,
                content: exercise.content,
                question: exercise.question,
                sample_answer: exercise.sample_answer,
                key_points: exercise.key_points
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
            <Sparkles className="w-6 h-6 text-purple-500" />
            Bulk Generate {type === 'scenario_analysis' ? 'Scenarios' : 'Logic Exercises'}
          </DialogTitle>
          <DialogDescription>
            This will generate approximately {totalTarget} exercises across all difficulty levels using AI.
            This may take several minutes.
          </DialogDescription>
        </DialogHeader>

        {!isGenerating ? (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-lg border border-purple-200">
              <h3 className="font-semibold text-lg mb-4">Generation Plan:</h3>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(targetCounts).map(([level, count]) => (
                  <div key={level} className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <span className="capitalize font-medium">{level}</span>
                    <span className="text-purple-600 font-bold">{count} exercises</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-purple-200">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Total:</span>
                  <span className="text-2xl font-bold text-purple-600">{totalTarget} exercises</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={generateExercises}
                className="flex-1 bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white"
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
                <Sparkles className="w-16 h-16 text-purple-500" />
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
