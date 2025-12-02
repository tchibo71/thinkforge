import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { BookOpen, GitBranch, Loader2, AlertCircle, PenLine, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function NarrativeEngine({ exercise, user, onComplete }) {
  const [currentBranch, setCurrentBranch] = useState(0);
  const [decisions, setDecisions] = useState([]);
  const [reasoning, setReasoning] = useState("");
  const [totalScore, setTotalScore] = useState(50);
  const [currentConsequence, setCurrentConsequence] = useState(null);
  const [isComplete, setIsComplete] = useState(false);
  const [finalEvaluation, setFinalEvaluation] = useState(null);
  const [reflectionJournal, setReflectionJournal] = useState("");
  const [showReflection, setShowReflection] = useState(false);

  // Fetch all consequences for this exercise from database
  const { data: consequences = [], isLoading } = useQuery({
    queryKey: ['scenarioConsequences', exercise.id],
    queryFn: () => base44.entities.ScenarioConsequence.filter({ exercise_id: exercise.id }),
  });

  // Get unique branch points to determine total branches
  const branchPoints = [...new Set(consequences.map(c => c.branch_point))].sort((a, b) => a - b);
  const totalBranches = branchPoints.length || 1;

  // Get choices for current branch
  const currentChoices = consequences.filter(c => c.branch_point === currentBranch);

  const handleChoice = async (choiceIndex) => {
    const consequence = consequences.find(
      c => c.branch_point === currentBranch && c.choice_id === choiceIndex
    );

    if (!consequence) return;

    const newDecision = {
      branch_point: currentBranch,
      choice: consequence.consequence_text,
      choice_id: choiceIndex,
      reasoning: reasoning
    };

    const newScore = totalScore + (consequence.score_modifier || 0);
    setTotalScore(Math.max(0, Math.min(100, newScore)));
    setDecisions([...decisions, newDecision]);
    setCurrentConsequence(consequence);
    setReasoning("");
    setShowReflection(true); // Show reflection after consequence
  };

  const handleReflectionSubmit = async () => {
    const consequence = currentConsequence;
    const allDecisions = [...decisions];
    
    // Add reflection to last decision
    if (allDecisions.length > 0) {
      allDecisions[allDecisions.length - 1].reflection = reflectionJournal;
    }

    setShowReflection(false);
    setReflectionJournal("");

    // Check if this is the final branch or has a final outcome
    if (consequence.final_outcome || currentBranch >= totalBranches - 1) {
      await completeNarrative(allDecisions, consequence, totalScore);
    } else {
      setCurrentBranch(currentBranch + 1);
      setCurrentConsequence(null);
    }
  };

  const completeNarrative = async (allDecisions, finalConsequence, score) => {
    const evaluation = {
      outcome_quality_score: score,
      final_narrative: finalConsequence.final_outcome || finalConsequence.consequence_text,
      evaluation: finalConsequence.evaluation_text || "Your decisions have shaped this outcome.",
      strengths: finalConsequence.strengths || ["Completed the scenario"],
      improvements: finalConsequence.improvements || ["Continue practicing critical thinking"]
    };

    setFinalEvaluation(evaluation);
    setIsComplete(true);

    // Save to database
    await base44.entities.NarrativePath.create({
      user_email: user.email,
      exercise_id: exercise.id,
      decisions: allDecisions,
      final_outcome: evaluation.final_narrative,
      outcome_quality_score: evaluation.outcome_quality_score
    });

    onComplete?.(evaluation);
  };

  // No consequences in database
  if (!isLoading && consequences.length === 0) {
    return (
      <Card className="border-2 border-amber-300 bg-amber-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-800">
            <AlertCircle className="w-5 h-5" />
            Narrative Not Available
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-amber-700">
            This scenario doesn't have decision tree data configured yet. 
            Please use the standard exercise mode or contact an administrator.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="border-2 border-purple-300">
        <CardContent className="p-8 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-600 mb-4" />
          <p className="text-slate-600">Loading narrative...</p>
        </CardContent>
      </Card>
    );
  }

  // Show completion screen
  if (isComplete && finalEvaluation) {
    return (
      <Card className="border-2 border-green-300">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-800">
            <BookOpen className="w-5 h-5" />
            Narrative Complete
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-2xl font-bold text-green-800 mb-2">Score: {finalEvaluation.outcome_quality_score}%</p>
            <p className="text-slate-700 whitespace-pre-wrap">{finalEvaluation.final_narrative}</p>
          </div>
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="font-semibold text-blue-900 mb-2">Evaluation:</p>
            <p className="text-slate-700">{finalEvaluation.evaluation}</p>
          </div>
          {finalEvaluation.strengths?.length > 0 && (
            <div>
              <p className="font-semibold text-green-800 mb-2">Strengths:</p>
              <ul className="list-disc list-inside text-slate-700">
                {finalEvaluation.strengths.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}
          {finalEvaluation.improvements?.length > 0 && (
            <div>
              <p className="font-semibold text-amber-800 mb-2">Areas for Improvement:</p>
              <ul className="list-disc list-inside text-slate-700">
                {finalEvaluation.improvements.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // Get the situation text for current branch
  const currentSituation = currentChoices[0]?.next_situation || exercise.content;

  return (
    <Card className="border-2 border-purple-300">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-purple-600" />
            Interactive Narrative
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline">Score: {totalScore}</Badge>
            <Badge className="bg-purple-600 text-white">
              <GitBranch className="w-3 h-3 mr-1" />
              Decision {currentBranch + 1}/{totalBranches}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {currentBranch === 0 && (
          <div className="bg-purple-50 p-4 rounded-lg border-2 border-purple-200 mb-4">
            <p className="text-slate-800 whitespace-pre-wrap">{exercise.content}</p>
          </div>
        )}

        {currentConsequence && (
          <div className="bg-amber-50 p-4 rounded-lg border-2 border-amber-200 mb-4">
            <p className="text-sm font-semibold text-amber-800 mb-1">Result of your choice:</p>
            <p className="text-slate-800">{currentConsequence.consequence_text}</p>
          </div>
        )}

        {/* Mandatory Reflection Journal */}
        {showReflection && currentConsequence && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-purple-50 to-blue-50 p-5 rounded-lg border-2 border-purple-300 mb-4"
          >
            <div className="flex items-center gap-2 mb-3">
              <PenLine className="w-5 h-5 text-purple-600" />
              <h4 className="font-semibold text-purple-900">"Why?" Reflection Journal</h4>
              <Badge variant="outline" className="text-xs border-purple-300 text-purple-700">Required</Badge>
            </div>
            <p className="text-sm text-slate-600 mb-3">
              Reflect on this consequence. Why did this happen? What could you have done differently?
            </p>
            <Textarea
              value={reflectionJournal}
              onChange={(e) => setReflectionJournal(e.target.value)}
              placeholder="Write your reflection here (minimum 150 characters)..."
              rows={4}
              className="mb-2 bg-white"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {reflectionJournal.length < 150 && (
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                )}
                <span className={`text-sm ${reflectionJournal.length >= 150 ? 'text-green-600' : 'text-amber-600'}`}>
                  {reflectionJournal.length}/150 characters
                </span>
              </div>
              <Button
                onClick={handleReflectionSubmit}
                disabled={reflectionJournal.length < 150}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                Continue
              </Button>
            </div>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={currentBranch}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <p className="text-slate-800 font-medium">{currentSituation}</p>
              </CardContent>
            </Card>

            <div>
              <label className="block font-semibold text-slate-900 mb-2">
                Your Reasoning:
              </label>
              <Textarea
                value={reasoning}
                onChange={(e) => setReasoning(e.target.value)}
                placeholder="Explain your thinking before making a choice..."
                rows={3}
                className="mb-4"
              />
            </div>

            {!showReflection && (
              <div className="space-y-3">
                <p className="font-semibold text-slate-900">Choose your action:</p>
                {currentChoices.map((consequence, index) => (
                  <Button
                    key={index}
                    onClick={() => handleChoice(consequence.choice_id)}
                    disabled={!reasoning.trim()}
                    variant="outline"
                    className="w-full justify-start text-left h-auto py-4 hover:bg-purple-50 hover:border-purple-300"
                  >
                    <div>
                      <Badge className="mb-2">Option {consequence.choice_id + 1}</Badge>
                      <p className="text-slate-800">{consequence.consequence_text}</p>
                    </div>
                  </Button>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {decisions.length > 0 && (
          <details className="bg-slate-100 p-3 rounded-lg mt-4">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">
              Your Journey So Far ({decisions.length} decisions)
            </summary>
            <div className="mt-3 space-y-2">
              {decisions.map((decision, i) => (
                <div key={i} className="bg-white p-3 rounded border-l-4 border-purple-500">
                  <p className="text-xs font-semibold text-purple-600 mb-1">Decision {i + 1}:</p>
                  <p className="text-sm text-slate-800">{decision.choice}</p>
                </div>
              ))}
            </div>
          </details>
        )}
      </CardContent>
    </Card>
  );
}