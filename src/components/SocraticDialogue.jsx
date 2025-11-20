import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageCircle, Send, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function SocraticDialogue({ exercise, userAnswer, onClose }) {
  const [dialogue, setDialogue] = useState([]);
  const [currentResponse, setCurrentResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const askSocraticQuestion = async (userResponse = null) => {
    setIsLoading(true);
    try {
      const prompt = `You are a Socratic educator helping a student think more deeply about their reasoning.

Exercise: ${exercise.title}
Original Question: ${exercise.question}
Student's Initial Answer: ${userAnswer}

${userResponse ? `Student's Latest Response: ${userResponse}` : 'This is the first Socratic question.'}

${dialogue.length > 0 ? `Previous Dialogue:\n${dialogue.map(d => `${d.speaker}: ${d.message}`).join('\n')}` : ''}

Ask a probing Socratic question that:
1. Makes them examine their assumptions
2. Challenges them to think deeper
3. Helps them discover gaps in their reasoning
4. Encourages them to consider alternative perspectives
5. Is supportive and educational, not confrontational

Keep the question concise (1-3 sentences). End with a genuine question mark.
If the student seems frustrated or their response contains anger/insults, gracefully conclude the dialogue with encouragement.

Return JSON:
{
  "question": "<your Socratic question>",
  "should_end": <boolean, true if dialogue should end>
}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            question: { type: "string" },
            should_end: { type: "boolean" }
          }
        }
      });

      if (response.should_end) {
        setDialogue([...dialogue, {
          speaker: "AI",
          message: response.question,
          timestamp: new Date().toISOString()
        }]);
        setTimeout(() => onClose?.(), 3000);
      } else {
        setDialogue([...dialogue, {
          speaker: "AI",
          message: response.question,
          timestamp: new Date().toISOString()
        }]);
      }
    } catch (error) {
      console.error("Error in Socratic dialogue:", error);
    }
    setIsLoading(false);
  };

  const handleUserResponse = async () => {
    if (!currentResponse.trim()) return;

    const newDialogue = [...dialogue, {
      speaker: "User",
      message: currentResponse,
      timestamp: new Date().toISOString()
    }];
    setDialogue(newDialogue);
    setCurrentResponse("");

    await askSocraticQuestion(currentResponse);
  };

  const startDialogue = () => {
    askSocraticQuestion();
  };

  return (
    <Card className="border-2 border-purple-300 bg-gradient-to-br from-purple-50 to-blue-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-purple-600" />
          Socratic Coaching Dialogue
        </CardTitle>
        <p className="text-sm text-slate-600">
          Explore your reasoning through guided questions. Answer honestly and think deeply.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {dialogue.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-slate-600 mb-4">
              Ready to explore your thinking? Click below to begin the dialogue.
            </p>
            <Button
              onClick={startDialogue}
              disabled={isLoading}
              className="bg-gradient-to-r from-purple-500 to-blue-600 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Starting...
                </>
              ) : (
                "Begin Socratic Dialogue"
              )}
            </Button>
          </div>
        ) : (
          <>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              <AnimatePresence>
                {dialogue.map((entry, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-4 rounded-lg ${
                      entry.speaker === "AI"
                        ? "bg-purple-100 border-l-4 border-purple-500"
                        : "bg-blue-100 border-l-4 border-blue-500"
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-600 mb-1">
                      {entry.speaker === "AI" ? "Coach" : "You"}
                    </p>
                    <p className="text-slate-800">{entry.message}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <div className="space-y-2">
              <Textarea
                value={currentResponse}
                onChange={(e) => setCurrentResponse(e.target.value)}
                placeholder="Share your thoughts..."
                className="bg-white"
                rows={3}
              />
              <div className="flex justify-between">
                <Button variant="outline" onClick={onClose}>
                  End Dialogue
                </Button>
                <Button
                  onClick={handleUserResponse}
                  disabled={isLoading || !currentResponse.trim()}
                  className="bg-gradient-to-r from-purple-500 to-blue-600 text-white"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Thinking...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Respond
                    </>
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}