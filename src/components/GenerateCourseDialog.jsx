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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function GenerateCourseDialog({ onClose }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState("");
  const queryClient = useQueryClient();

  const courseOutline = [
    { title: "Introduction to Logic", content: "What is logic, formal vs informal reasoning, importance of logical thinking" },
    { title: "Basic Logical Concepts", content: "Statements, truth values, logical connectives, compound statements" },
    { title: "Propositional Logic", content: "Propositions, logical operators, truth tables" },
    { title: "Logical Equivalence", content: "Tautologies, contradictions, logical equivalence, laws of logic" },
    { title: "Arguments and Validity", content: "Premises and conclusions, valid vs invalid arguments, sound arguments" },
    { title: "Deductive Reasoning", content: "Modus ponens, modus tollens, hypothetical syllogism, disjunctive syllogism" },
    { title: "Inductive Reasoning", content: "Inductive arguments, analogical reasoning, statistical reasoning, strength of induction" },
    { title: "Fallacies Part 1", content: "Formal fallacies, affirming the consequent, denying the antecedent" },
    { title: "Fallacies Part 2", content: "Informal fallacies, ad hominem, straw man, false dilemma, slippery slope" },
    { title: "Categorical Logic", content: "Categories, categorical propositions, Venn diagrams, distribution" },
    { title: "Categorical Syllogisms", content: "Structure of syllogisms, validity testing, rules for validity" },
    { title: "Predicate Logic Basics", content: "Predicates, quantifiers, universal and existential quantification" },
    { title: "Predicate Logic Translation", content: "Translating English to predicate logic, nested quantifiers, scope" },
    { title: "Rules of Inference", content: "Addition, simplification, conjunction, disjunctive syllogism, resolution" },
    { title: "Proof Techniques", content: "Direct proof, indirect proof, proof by contradiction, proof by contrapositive" },
    { title: "Mathematical Induction", content: "Principle of mathematical induction, base case, inductive step, applications" },
    { title: "Set Theory Basics", content: "Sets, subsets, set operations, Venn diagrams for sets" },
    { title: "Relations and Functions", content: "Binary relations, properties of relations, functions, composition" },
    { title: "Boolean Algebra", content: "Boolean operations, Boolean expressions, simplification, De Morgan's laws" },
    { title: "Logic Gates and Circuits", content: "AND, OR, NOT gates, circuit design, truth tables for circuits" },
    { title: "Modal Logic Introduction", content: "Necessity and possibility, modal operators, possible worlds" },
    { title: "Conditional Reasoning", content: "Material conditional, biconditional, conditional statements in arguments" },
    { title: "Argument Analysis", content: "Identifying premises and conclusions, argument structure, enthymemes" },
    { title: "Informal Logic", content: "Everyday reasoning, language and logic, ambiguity, vagueness" },
    { title: "Critical Thinking", content: "Evaluating sources, identifying bias, recognizing assumptions" },
    { title: "Paradoxes", content: "Liar paradox, Russell's paradox, sorites paradox, resolution strategies" },
    { title: "Logical Consistency", content: "Consistent vs inconsistent sets, testing for consistency" },
    { title: "Logical Implication", content: "Semantic entailment, logical consequence, valid argument forms" },
    { title: "Normal Forms", content: "Conjunctive normal form, disjunctive normal form, conversion procedures" },
    { title: "Decision Procedures", content: "Decidability, truth trees, semantic tableaux" },
    { title: "Metalogic", content: "Syntax vs semantics, object language vs metalanguage, completeness" },
    { title: "Soundness and Completeness", content: "Soundness theorem, completeness theorem, Gödel's theorems" },
    { title: "Non-Classical Logics", content: "Fuzzy logic, many-valued logic, relevance logic, paraconsistent logic" },
    { title: "Temporal Logic", content: "Time in logic, temporal operators, reasoning about change" },
    { title: "Epistemic Logic", content: "Knowledge and belief, epistemic operators, common knowledge" },
    { title: "Deontic Logic", content: "Obligation and permission, deontic operators, normative reasoning" },
    { title: "Logic in Computer Science", content: "Logic programming, automated theorem proving, verification" },
    { title: "Logic in Philosophy", content: "Philosophical logic, philosophy of logic, ontological arguments" },
    { title: "Applied Logic", content: "Legal reasoning, ethical reasoning, scientific reasoning" },
    { title: "Advanced Topics and Review", content: "Second-order logic, higher-order logic, comprehensive review" }
  ];

  const generateCourse = async () => {
    setIsGenerating(true);
    setProgress(0);

    try {
      // Create the course
      setCurrentStep("Creating course...");
      const course = await base44.entities.Course.create({
        title: "Comprehensive University Logic Course",
        description: "A complete university-level course covering propositional logic, predicate logic, formal reasoning, fallacies, proof techniques, and advanced logical systems. Perfect for philosophy, mathematics, computer science, and law students.",
        price: 199,
        is_premium: true,
        total_lessons: 40,
        free_lessons: 5
      });

      // Generate each lesson
      for (let i = 0; i < courseOutline.length; i++) {
        setCurrentStep(`Generating lesson ${i + 1} of ${courseOutline.length}...`);
        setProgress(((i + 1) / courseOutline.length) * 100);

        const lessonData = courseOutline[i];
        
        const prompt = `Create a comprehensive university-level logic lesson on: ${lessonData.title}

Topic Overview: ${lessonData.content}

Create a detailed lesson with:
1. Clear explanation of concepts (800-1200 words in markdown format)
2. Multiple examples with step-by-step explanations
3. Key definitions and theorems
4. 3-5 practice exercises with answers and detailed explanations

Structure the content in markdown with:
- Headers (##, ###)
- Bold and italic for emphasis
- Code blocks for logical formulas
- Bullet points and numbered lists
- Clear examples in blockquotes

Return as JSON:
{
  "content": "markdown formatted lesson content",
  "exercises": [
    {
      "question": "practice question",
      "answer": "correct answer",
      "explanation": "detailed explanation"
    }
  ]
}`;

        const generated = await base44.integrations.Core.InvokeLLM({
          prompt,
          response_json_schema: {
            type: "object",
            properties: {
              content: { type: "string" },
              exercises: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    question: { type: "string" },
                    answer: { type: "string" },
                    explanation: { type: "string" }
                  }
                }
              }
            }
          }
        });

        await base44.entities.Lesson.create({
          course_id: course.id,
          lesson_number: i + 1,
          title: lessonData.title,
          content: generated.content,
          exercises: generated.exercises,
          is_free: i < 5 // First 5 lessons are free
        });

        await new Promise(resolve => setTimeout(resolve, 500));
      }

      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['lessons'] });
      onClose();
      
    } catch (error) {
      console.error("Error generating course:", error);
    }
    
    setIsGenerating(false);
  };

  return (
    <Dialog open={true} onOpenChange={!isGenerating ? onClose : undefined}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Sparkles className="w-6 h-6 text-indigo-500" />
            Generate University Logic Course
          </DialogTitle>
          <DialogDescription>
            This will create a comprehensive 40-lesson university-level logic course with exercises. This may take 10-15 minutes.
          </DialogDescription>
        </DialogHeader>

        {!isGenerating ? (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-6 rounded-lg border border-indigo-200">
              <h3 className="font-semibold text-lg mb-3">Course Details:</h3>
              <ul className="space-y-2 text-sm text-slate-700">
                <li>• 40 comprehensive lessons</li>
                <li>• First 5 lessons free, remaining 35 require purchase</li>
                <li>• Price: $199 (one-time payment)</li>
                <li>• Covers propositional logic, predicate logic, fallacies, proof techniques, and more</li>
                <li>• Practice exercises with detailed explanations</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={generateCourse}
                className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Course
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 py-4">
            <div className="text-center">
              <p className="text-lg font-semibold mb-2">{currentStep}</p>
              <p className="text-sm text-slate-600">
                This will take approximately 10-15 minutes. Please don't close this window.
              </p>
            </div>

            <div className="space-y-2">
              <Progress value={progress} className="h-3" />
              <p className="text-sm text-center text-slate-600">
                {Math.round(progress)}% complete
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}