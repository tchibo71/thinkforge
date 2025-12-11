import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, Loader2, Trophy, CheckCircle2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";

export default function PracticeExercises({ user }) {
  const [selectedDomain, setSelectedDomain] = useState("General");
  const [selectedDifficulty, setSelectedDifficulty] = useState("beginner");
  const [activeExercise, setActiveExercise] = useState(null);
  const [userAnswers, setUserAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const queryClient = useQueryClient();

  const { data: exercises = [] } = useQuery({
    queryKey: ['practiceExercises', selectedDomain, selectedDifficulty],
    queryFn: () => base44.entities.PracticeExercise.filter({
      domain: selectedDomain,
      difficulty: selectedDifficulty
    }),
    initialData: []
  });

  const { data: scores = [] } = useQuery({
    queryKey: ['practiceScores', user?.email],
    queryFn: () => user ? base44.entities.PracticeScore.filter({ user_email: user.email }) : [],
    enabled: !!user,
    initialData: []
  });

  const generateExercisesMutation = useMutation({
    mutationFn: async () => {
      const prompt = `Generate 10 practice exercises for Systems Synthesis learning.

Domain: ${selectedDomain}
Difficulty: ${selectedDifficulty}

For each exercise, provide:
1. 5-8 facts to categorize
2. Correct bucket for each fact with explanation
3. 3-5 relationships between facts with explanations
4. Expected patterns students should identify
5. Learning objectives

Return as JSON:
{
  "exercises": [
    {
      "dataset": [
        {"fact": "...", "correct_bucket": "cause", "explanation": "..."}
      ],
      "relationships": [
        {"from": 0, "to": 1, "type": "enables", "explanation": "..."}
      ],
      "expected_patterns": ["bottleneck", "leverage_point"],
      "learning_objectives": ["Identify causal relationships", "Recognize bottlenecks"]
    }
  ]
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            exercises: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  dataset: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        fact: { type: "string" },
                        correct_bucket: { type: "string" },
                        explanation: { type: "string" }
                      }
                    }
                  },
                  relationships: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        from: { type: "number" },
                        to: { type: "number" },
                        type: { type: "string" },
                        explanation: { type: "string" }
                      }
                    }
                  },
                  expected_patterns: { type: "array", items: { type: "string" } },
                  learning_objectives: { type: "array", items: { type: "string" } }
                }
              }
            }
          }
        }
      });

      // Create all exercises
      const created = [];
      for (const ex of response.exercises) {
        const exercise = await base44.entities.PracticeExercise.create({
          domain: selectedDomain,
          difficulty: selectedDifficulty,
          dataset: ex.dataset,
          relationships: ex.relationships,
          expected_patterns: ex.expected_patterns,
          learning_objectives: ex.learning_objectives
        });
        created.push(exercise);
      }

      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['practiceExercises'] });
    }
  });

  const submitScoreMutation = useMutation({
    mutationFn: async (scoreData) => {
      return base44.entities.PracticeScore.create(scoreData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['practiceScores'] });
    }
  });

  const startExercise = (exercise) => {
    setActiveExercise(exercise);
    setUserAnswers({});
    setShowResults(false);
  };

  const submitAnswer = (factIndex, bucket) => {
    setUserAnswers({
      ...userAnswers,
      [factIndex]: bucket
    });
  };

  const calculateScore = () => {
    if (!activeExercise) return 0;

    const dataset = activeExercise.dataset;
    let correct = 0;

    dataset.forEach((item, index) => {
      if (userAnswers[index] === item.correct_bucket) {
        correct++;
      }
    });

    return (correct / dataset.length) * 100;
  };

  const handleSubmit = () => {
    const score = calculateScore();
    setShowResults(true);

    if (user) {
      submitScoreMutation.mutate({
        user_email: user.email,
        exercise_id: activeExercise.id,
        categorization_score: score,
        relationship_score: 0,
        pattern_score: 0,
        total_score: score,
        time_spent: 0,
        completed: true
      });
    }
  };

  const BUCKETS = ['cause', 'effect', 'resource', 'constraint', 'stakeholder', 'risk', 'opportunity', 'assumption'];

  if (activeExercise) {
    const score = calculateScore();
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              Practice Exercise
            </CardTitle>
            <Button variant="outline" size="sm" onClick={() => setActiveExercise(null)}>
              Exit
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {activeExercise.learning_objectives && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-semibold text-blue-900 mb-2">Learning Objectives:</p>
                <ul className="text-sm text-blue-800 space-y-1">
                  {activeExercise.learning_objectives.map((obj, i) => (
                    <li key={i}>• {obj}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-3">
              {activeExercise.dataset.map((item, index) => (
                <div key={index} className="p-4 bg-slate-50 rounded-lg border-2">
                  <p className="text-sm text-slate-700 mb-3">{item.fact}</p>
                  <Select
                    value={userAnswers[index] || ""}
                    onValueChange={(val) => submitAnswer(index, val)}
                    disabled={showResults}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select bucket" />
                    </SelectTrigger>
                    <SelectContent>
                      {BUCKETS.map(bucket => (
                        <SelectItem key={bucket} value={bucket}>{bucket}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {showResults && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className={`mt-3 p-3 rounded ${userAnswers[index] === item.correct_bucket ? 'bg-green-50 border border-green-300' : 'bg-red-50 border border-red-300'}`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        {userAnswers[index] === item.correct_bucket ? (
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        ) : (
                          <X className="w-5 h-5 text-red-600" />
                        )}
                        <span className="font-semibold text-sm">
                          Correct: {item.correct_bucket}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">{item.explanation}</p>
                    </motion.div>
                  )}
                </div>
              ))}
            </div>

            {showResults && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 bg-gradient-to-r from-purple-500 to-blue-600 rounded-lg text-white text-center"
              >
                <Trophy className="w-12 h-12 mx-auto mb-3" />
                <p className="text-3xl font-bold mb-2">{score.toFixed(0)}%</p>
                <p className="text-sm opacity-90">
                  {score >= 80 ? 'Excellent work!' : score >= 60 ? 'Good effort!' : 'Keep practicing!'}
                </p>
              </motion.div>
            )}

            <Button
              onClick={handleSubmit}
              disabled={Object.keys(userAnswers).length !== activeExercise.dataset.length || showResults}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600"
            >
              {showResults ? 'Submitted' : 'Submit Answers'}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="w-5 h-5" />
          Practice Exercises
        </CardTitle>
        <p className="text-sm text-slate-600">
          AI-generated practice sets with scoring
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Domain</label>
            <Select value={selectedDomain} onValueChange={setSelectedDomain}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['General', 'Business', 'Engineering', 'Healthcare', 'Education'].map(d => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Difficulty</label>
            <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['beginner', 'intermediate', 'advanced', 'expert'].map(d => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {exercises.length === 0 && (
          <Button
            onClick={() => generateExercisesMutation.mutate()}
            disabled={generateExercisesMutation.isPending}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600"
          >
            {generateExercisesMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating 10 Exercises...
              </>
            ) : (
              'Generate Practice Exercises'
            )}
          </Button>
        )}

        {exercises.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Available Exercises: {exercises.length}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => generateExercisesMutation.mutate()}
                disabled={generateExercisesMutation.isPending}
              >
                Regenerate
              </Button>
            </div>
            {exercises.map((ex, i) => {
              const userScore = scores.find(s => s.exercise_id === ex.id);
              return (
                <div key={ex.id} className="p-3 bg-slate-50 rounded-lg border flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">Exercise {i + 1}</p>
                    <p className="text-xs text-slate-600">
                      {ex.dataset.length} facts • {ex.relationships?.length || 0} relationships
                    </p>
                    {userScore && (
                      <Badge className="mt-1 bg-green-600">{userScore.total_score.toFixed(0)}%</Badge>
                    )}
                  </div>
                  <Button size="sm" onClick={() => startExercise(ex)}>
                    {userScore ? 'Retry' : 'Start'}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}