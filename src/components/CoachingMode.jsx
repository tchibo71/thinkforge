import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GraduationCap, Lightbulb, Target, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

export default function CoachingMode({ exercise, userAnswer, score, userSkills, onComplete }) {
  const [microLessons, setMicroLessons] = useState([]);
  const [currentLesson, setCurrentLesson] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [interactiveAnswer, setInteractiveAnswer] = useState("");

  const generateCoaching = async () => {
    setIsGenerating(true);
    try {
      // Identify weaknesses from user skills
      const weaknesses = [];
      if (userSkills?.fallacy_detection_score < 70) weaknesses.push("fallacy detection");
      if (userSkills?.argument_coherence_score < 70) weaknesses.push("argument coherence");
      if (userSkills?.critical_analysis_score < 70) weaknesses.push("critical analysis");

      const prompt = `You are a personalized reasoning coach. Generate 2-3 targeted micro-lessons to help this user improve.

Exercise: ${exercise.title}
User's Answer: ${userAnswer}
Score: ${score}
Identified Weaknesses: ${weaknesses.join(", ") || "general improvement needed"}

Create micro-lessons that:
1. Address specific gaps in their reasoning
2. Provide clear, actionable guidance
3. Include an interactive practice element
4. Build on what they did well

Return JSON with array of lessons:
{
  "lessons": [
    {
      "title": "<lesson title>",
      "concept": "<core concept to learn>",
      "explanation": "<clear explanation 100-150 words>",
      "example": "<relevant example>",
      "practice_prompt": "<interactive question for practice>",
      "expected_insight": "<what they should realize>"
    }
  ]
}`;

      const coaching = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            lessons: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  concept: { type: "string" },
                  explanation: { type: "string" },
                  example: { type: "string" },
                  practice_prompt: { type: "string" },
                  expected_insight: { type: "string" }
                }
              }
            }
          }
        }
      });

      setMicroLessons(coaching.lessons);
    } catch (error) {
      console.error("Error generating coaching:", error);
    }
    setIsGenerating(false);
  };

  const handlePracticeSubmit = async () => {
    if (!interactiveAnswer.trim()) return;

    const lesson = microLessons[currentLesson];
    
    const feedbackPrompt = `User's practice answer: ${interactiveAnswer}
Expected insight: ${lesson.expected_insight}

Did they demonstrate understanding? Provide brief encouraging feedback (2-3 sentences).

Return JSON:
{
  "understood": <boolean>,
  "feedback": "<encouraging feedback>"
}`;

    const feedback = await base44.integrations.Core.InvokeLLM({
      prompt: feedbackPrompt,
      response_json_schema: {
        type: "object",
        properties: {
          understood: { type: "boolean" },
          feedback: { type: "string" }
        }
      }
    });

    // Show feedback and move to next lesson
    alert(feedback.feedback);
    
    if (currentLesson < microLessons.length - 1) {
      setCurrentLesson(currentLesson + 1);
      setInteractiveAnswer("");
    } else {
      onComplete?.();
    }
  };

  if (microLessons.length === 0) {
    return (
      <Card className="border-2 border-green-300 bg-green-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-green-600" />
            Personalized Coaching
          </CardTitle>
          <p className="text-sm text-slate-600">
            Get targeted micro-lessons to improve your reasoning
          </p>
        </CardHeader>
        <CardContent>
          <Button
            onClick={generateCoaching}
            disabled={isGenerating}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating Your Lessons...
              </>
            ) : (
              <>
                <GraduationCap className="w-4 h-4 mr-2" />
                Start Coaching Session
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const lesson = microLessons[currentLesson];

  return (
    <Card className="border-2 border-green-300">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-green-600" />
            {lesson.title}
          </CardTitle>
          <Badge className="bg-green-600 text-white">
            Lesson {currentLesson + 1}/{microLessons.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <motion.div
          key={currentLesson}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-start gap-2 mb-2">
                <Lightbulb className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-blue-900 mb-1">{lesson.concept}</p>
                  <p className="text-sm text-slate-700">{lesson.explanation}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-purple-50 border-purple-200 mt-4">
            <CardContent className="p-4">
              <p className="font-semibold text-purple-900 mb-2">Example:</p>
              <p className="text-sm text-slate-700 italic">{lesson.example}</p>
            </CardContent>
          </Card>

          <Card className="bg-green-50 border-green-200 mt-4">
            <CardContent className="p-4">
              <p className="font-semibold text-green-900 mb-3">Practice:</p>
              <p className="text-sm text-slate-700 mb-3">{lesson.practice_prompt}</p>
              <textarea
                value={interactiveAnswer}
                onChange={(e) => setInteractiveAnswer(e.target.value)}
                placeholder="Your answer..."
                className="w-full p-3 border rounded-lg min-h-[100px]"
              />
              <Button
                onClick={handlePracticeSubmit}
                disabled={!interactiveAnswer.trim()}
                className="mt-3 bg-green-600 text-white"
              >
                Submit Practice Answer
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </CardContent>
    </Card>
  );
}