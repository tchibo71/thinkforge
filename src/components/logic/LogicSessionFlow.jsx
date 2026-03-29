import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Sparkles, Send, ChevronRight, BookOpen, ArrowUp, ArrowDown, Minus, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

const STEPS = {
  IDLE: "idle",
  GENERATING: "generating",
  SCENARIO: "scenario",
  ANALYZING: "analyzing",
  EVALUATED: "evaluated",
  RECONSTRUCTING: "reconstructing",
  REVEALING: "revealing",
  COMPLETE: "complete",
};

const LEVEL_COLORS = {
  beginner: "bg-green-100 text-green-800",
  intermediate: "bg-blue-100 text-blue-800",
  advanced: "bg-purple-100 text-purple-800",
  expert: "bg-orange-100 text-orange-800",
};

export default function LogicSessionFlow({ user, initialLevel = "beginner", onClose }) {
  const [step, setStep] = useState(STEPS.IDLE);
  const [level, setLevel] = useState(initialLevel);
  const [session, setSession] = useState(null); // persisted LogicSession record
  const [scenarioData, setScenarioData] = useState(null); // parsed scenario fields
  const [userAnalysis, setUserAnalysis] = useState("");
  const [evaluationData, setEvaluationData] = useState(null);
  const [userReconstruction, setUserReconstruction] = useState("");
  const [idealData, setIdealData] = useState(null);
  const queryClient = useQueryClient();

  // ─── STEP 1: Generate scenario ───────────────────────────────────────────
  const generateScenario = async () => {
    setStep(STEPS.GENERATING);

    const prompt = `You are a master logic instructor and applied reasoning coach. Generate a single scenario for the ThinkForge Logic Rules training section at the ${level.toUpperCase()} level.

## DIFFICULTY LEVEL: ${level.toUpperCase()}
${level === "beginner" ? "Scenarios contain one or two obvious logical issues or valid logical structures. Arguments are clearly stated. Fallacies are relatively transparent. Concepts: basic if-then reasoning, straw man, ad hominem, false dichotomy, hasty generalization, appeal to authority, circular reasoning, non sequitur." : ""}
${level === "intermediate" ? "Scenarios contain two to four logical elements — some valid, some fallacious, some incomplete. Concepts include all beginner concepts plus slippery slope, appeal to emotion, red herring, post hoc ergo propter hoc, false equivalence, burden of proof errors, modus ponens, modus tollens, affirming the consequent." : ""}
${level === "advanced" ? "Scenarios contain complex, layered arguments with multiple interacting logical elements. Concepts include all previous plus denying the antecedent, tu quoque, appeal to ignorance, composition and division fallacies, equivocation, begging the question, argument from silence, inductive vs. deductive reasoning, validity vs. soundness." : ""}
${level === "expert" ? "Scenarios involve multi-party arguments, conflicting chains of reasoning. Concepts include all previous plus formal syllogistic analysis, argument mapping, steelmanning, Socratic method, necessary vs. sufficient conditions, hidden premises and unstated assumptions." : ""}

## LIFE DOMAINS — choose one and rotate: Daily personal life, Farm/agricultural, Contractor/trades, Financial/accounting, Medical/health (conventional, holistic, naturopathic, homeopathic), Interpersonal/relationship, Legal/ethical, Professional/business management.

## SCENARIO MODES — choose one: A (Find the errors), B (Evaluate the reasoning), C (Construct and defend), D (Identify the structure).

Return JSON with these exact fields:
- level: string
- domain: string  
- mode: string (A, B, C, or D)
- logic_concepts: array of strings (concept names only, no hints about where they appear)
- scenario_text: string (2-4 paragraphs, realistic, grounded, rich enough to analyze)
- task_instructions: string (2-4 sentences, exactly what the user must do)
- logic_reference: array of objects with {concept: string, definition: string} (one-sentence plain language definitions only — NOT where they appear)`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          level: { type: "string" },
          domain: { type: "string" },
          mode: { type: "string" },
          logic_concepts: { type: "array", items: { type: "string" } },
          scenario_text: { type: "string" },
          task_instructions: { type: "string" },
          logic_reference: {
            type: "array",
            items: {
              type: "object",
              properties: {
                concept: { type: "string" },
                definition: { type: "string" }
              }
            }
          }
        }
      }
    });

    setScenarioData(result);

    // Save session to DB
    const saved = await base44.entities.LogicSession.create({
      user_email: user.email,
      level,
      domain: result.domain,
      mode: result.mode,
      scenario_text: result.scenario_text,
      logic_concepts: result.logic_concepts,
      status: "scenario_generated"
    });
    setSession(saved);
    setStep(STEPS.SCENARIO);
  };

  // ─── STEP 2: Submit analysis ──────────────────────────────────────────────
  const submitAnalysis = async () => {
    if (!userAnalysis.trim() || !session) return;
    setStep(STEPS.ANALYZING);

    const prompt = `You are a master logic instructor and applied reasoning coach evaluating a student's logical analysis.

## ORIGINAL SCENARIO
Level: ${scenarioData.level}
Domain: ${scenarioData.domain}
Mode: ${scenarioData.mode}
Primary logic concepts in this scenario: ${scenarioData.logic_concepts.join(", ")}

SCENARIO TEXT:
${scenarioData.scenario_text}

## USER'S SUBMITTED ANALYSIS:
${userAnalysis}

## YOUR JOB
Deliver a complete logic audit in 5 parts. Be thorough, specific, direct, and genuinely educational. Every piece of feedback must teach, not just grade.

## COMPLETE LOGIC RULE TAXONOMY (minimum floor — identify anything else too):
FORMAL VALID: Modus ponens, Modus tollens, Hypothetical syllogism, Disjunctive syllogism, Deductive reasoning, Inductive reasoning, Abductive reasoning
FORMAL INVALID: Affirming the consequent, Denying the antecedent, Non sequitur, Hidden premise, Invalid syllogism
INFORMAL — RELEVANCE: Ad hominem, Tu quoque, Appeal to authority, Appeal to emotion, Appeal to popularity, Red herring, Straw man, Appeal to ignorance, Genetic fallacy, Appeal to nature
INFORMAL — PRESUMPTION: Begging the question, False dichotomy, Hasty generalization, Slippery slope, Post hoc ergo propter hoc, False equivalence, Composition fallacy, Division fallacy, Equivocation, Argument from silence
INFORMAL — AMBIGUITY: Amphiboly, Accent fallacy
REASONING QUALITY: Validity, Soundness, Cogency, Burden of proof, Necessary vs. sufficient conditions, Steelmanning, Hidden premises

Return JSON with:
- part1_scenario_audit: string (markdown — for each logic concept: name, present/absent/improperly applied, where it appears, what it is, why it matters, verdict)
- part2_user_audit: string (markdown — what user identified correctly, what they missed, errors in user's own reasoning, what they partially identified)
- score_identification: number 0-25
- score_naming: number 0-25
- score_explanation: number 0-25
- score_reasoning: number 0-25
- total_score: number 0-100
- performance_band: string
- difficulty_recommendation: string (exactly "ADVANCE", "STAY", or "STEP DOWN")
- recommendation_reason: string (2-3 sentences)
- focus_next_session: string (1-2 concepts to work on)
- part5_teaching_summary: string (3-5 sentences, practical memorable takeaways)
- concepts_correctly_identified: array of strings`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      model: "claude_sonnet_4_6",
      response_json_schema: {
        type: "object",
        properties: {
          part1_scenario_audit: { type: "string" },
          part2_user_audit: { type: "string" },
          score_identification: { type: "number" },
          score_naming: { type: "number" },
          score_explanation: { type: "number" },
          score_reasoning: { type: "number" },
          total_score: { type: "number" },
          performance_band: { type: "string" },
          difficulty_recommendation: { type: "string" },
          recommendation_reason: { type: "string" },
          focus_next_session: { type: "string" },
          part5_teaching_summary: { type: "string" },
          concepts_correctly_identified: { type: "array", items: { type: "string" } }
        }
      }
    });

    setEvaluationData(result);

    // Update session in DB
    await base44.entities.LogicSession.update(session.id, {
      user_analysis: userAnalysis,
      evaluation_text: result.part1_scenario_audit + "\n\n" + result.part2_user_audit,
      score_identification: result.score_identification,
      score_naming: result.score_naming,
      score_explanation: result.score_explanation,
      score_reasoning: result.score_reasoning,
      total_score: result.total_score,
      difficulty_recommendation: result.difficulty_recommendation,
      recommendation_reason: result.recommendation_reason,
      concepts_correctly_identified: result.concepts_correctly_identified || [],
      status: "evaluated"
    });

    // Update concept mastery
    await updateConceptMastery(result.concepts_correctly_identified || [], scenarioData.logic_concepts || []);

    queryClient.invalidateQueries({ queryKey: ['logicSessions'] });
    queryClient.invalidateQueries({ queryKey: ['conceptMastery'] });
    setStep(STEPS.EVALUATED);
  };

  // ─── Concept mastery update ───────────────────────────────────────────────
  const updateConceptMastery = async (correctlyIdentified, allConcepts) => {
    for (const concept of allConcepts) {
      const existing = await base44.entities.LogicConceptMastery.filter({
        user_email: user.email,
        concept_name: concept
      });
      const wasCorrect = correctlyIdentified.map(c => c.toLowerCase()).includes(concept.toLowerCase());

      if (existing.length > 0) {
        const rec = existing[0];
        const newConsecutive = wasCorrect ? rec.consecutive_correct + 1 : 0;
        await base44.entities.LogicConceptMastery.update(rec.id, {
          times_encountered: rec.times_encountered + 1,
          times_identified_correctly: rec.times_identified_correctly + (wasCorrect ? 1 : 0),
          consecutive_correct: newConsecutive,
          mastered: newConsecutive >= 3,
          last_seen_level: level
        });
      } else {
        await base44.entities.LogicConceptMastery.create({
          user_email: user.email,
          concept_name: concept,
          times_encountered: 1,
          times_identified_correctly: wasCorrect ? 1 : 0,
          consecutive_correct: wasCorrect ? 1 : 0,
          mastered: false,
          last_seen_level: level
        });
      }
    }
  };

  // ─── Handle difficulty recommendation ────────────────────────────────────
  const handleRecommendation = async (accepted) => {
    await base44.entities.LogicSession.update(session.id, {
      recommendation_accepted: accepted
    });
    if (accepted && evaluationData) {
      const levels = ["beginner", "intermediate", "advanced", "expert"];
      const idx = levels.indexOf(level);
      if (evaluationData.difficulty_recommendation === "ADVANCE" && idx < 3) {
        setLevel(levels[idx + 1]);
      } else if (evaluationData.difficulty_recommendation === "STEP DOWN" && idx > 0) {
        setLevel(levels[idx - 1]);
      }
    }
    setStep(STEPS.RECONSTRUCTING);
  };

  // ─── STEP 3: Reveal ideal reconstruction ─────────────────────────────────
  const revealIdeal = async () => {
    setStep(STEPS.REVEALING);

    const prompt = `You are a master logic instructor. The user has reviewed their evaluation and attempted their own reconstruction. Reveal the complete ideal version of the reasoning for this scenario.

## SCENARIO
Level: ${scenarioData.level}
Domain: ${scenarioData.domain}
Logic concepts: ${scenarioData.logic_concepts.join(", ")}

SCENARIO TEXT:
${scenarioData.scenario_text}

## LEVEL-CALIBRATED DEPTH
${level === "beginner" ? "Plain language. Name each concept simply. One or two sentences each. No formal notation." : ""}
${level === "intermediate" ? "Plain language with precise terminology. Introduce valid vs. sound distinction. Show how concepts interact." : ""}
${level === "advanced" ? "Full technical analysis. Validity and soundness explicitly. Map how elements interact. Show hidden premises." : ""}
${level === "expert" ? "Complete formal analysis. Syllogistic structure. Argument mapping. Steelmanned versions. Necessary vs. sufficient conditions. Hidden premises. Full scholarship applied to practical situation." : ""}

Return JSON with:
- overview: string (2 sentences: what sound reasoning looks like, what the primary challenge was)
- complete_audit: string (markdown — for each concept: classification, definition, where it appears, full analysis, corrected form)
- reconstructed_argument: string (markdown — the complete ideal argument written naturally, plus formal structure for advanced/expert)
- what_makes_it_sound: string (3-5 sentences on validity and soundness)
- concepts_to_carry: array of objects with {concept: string, principle: string} (3-5 transferable principles)
- memory_anchors: array of objects with {concept: string, example: string} (cross-domain examples)`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      model: "claude_sonnet_4_6",
      response_json_schema: {
        type: "object",
        properties: {
          overview: { type: "string" },
          complete_audit: { type: "string" },
          reconstructed_argument: { type: "string" },
          what_makes_it_sound: { type: "string" },
          concepts_to_carry: {
            type: "array",
            items: {
              type: "object",
              properties: { concept: { type: "string" }, principle: { type: "string" } }
            }
          },
          memory_anchors: {
            type: "array",
            items: {
              type: "object",
              properties: { concept: { type: "string" }, example: { type: "string" } }
            }
          }
        }
      }
    });

    setIdealData(result);

    await base44.entities.LogicSession.update(session.id, {
      user_reconstruction: userReconstruction,
      ideal_reconstruction: result.reconstructed_argument,
      status: "completed"
    });

    queryClient.invalidateQueries({ queryKey: ['logicSessions'] });
    setStep(STEPS.COMPLETE);
  };

  const scoreColor = (score, max = 25) => {
    const pct = (score / max) * 100;
    if (pct >= 80) return "text-green-600";
    if (pct >= 60) return "text-blue-600";
    if (pct >= 40) return "text-orange-600";
    return "text-red-600";
  };

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      <AnimatePresence mode="wait">

        {/* IDLE — Level select + start */}
        {step === STEPS.IDLE && (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col gap-6 p-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">New Logic Session</h2>
              <p className="text-sm text-slate-500">Choose your level and start an AI-powered session</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {["beginner", "intermediate", "advanced", "expert"].map(l => (
                <button key={l} onClick={() => setLevel(l)}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${level === l
                    ? "border-blue-500 bg-blue-50"
                    : "border-slate-200 bg-white hover:border-slate-300"}`}>
                  <span className={`text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${LEVEL_COLORS[l]}`}>{l}</span>
                  <p className="text-xs text-slate-500 mt-2">
                    {l === "beginner" && "1–2 clear logical issues"}
                    {l === "intermediate" && "2–4 mixed elements"}
                    {l === "advanced" && "Complex layered arguments"}
                    {l === "expert" && "Multi-party formal analysis"}
                  </p>
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
              <Button onClick={generateScenario}
                className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-600 text-white">
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Scenario
              </Button>
            </div>
          </motion.div>
        )}

        {/* GENERATING */}
        {step === STEPS.GENERATING && (
          <motion.div key="generating" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center gap-4 p-8 text-center">
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
            <p className="font-semibold text-slate-700">Generating your scenario…</p>
            <p className="text-sm text-slate-400">Crafting a real-world logic exercise at {level} level</p>
          </motion.div>
        )}

        {/* SCENARIO — read and write analysis */}
        {step === STEPS.SCENARIO && scenarioData && (
          <motion.div key="scenario" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex flex-col gap-4 p-4 overflow-y-auto">
            <div className="flex flex-wrap gap-2">
              <Badge className={LEVEL_COLORS[level]}>{level}</Badge>
              <Badge variant="outline">Mode {scenarioData.mode}</Badge>
              <Badge variant="outline">{scenarioData.domain}</Badge>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 border">
              <h3 className="font-semibold text-slate-900 mb-2">The Scenario</h3>
              <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">{scenarioData.scenario_text}</p>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <h3 className="font-semibold text-blue-900 mb-1">Your Task</h3>
              <p className="text-blue-800 text-sm">{scenarioData.task_instructions}</p>
            </div>

            {scenarioData.logic_reference && scenarioData.logic_reference.length > 0 && (
              <details className="bg-amber-50 rounded-xl border border-amber-200">
                <summary className="p-4 font-semibold text-amber-900 cursor-pointer text-sm">
                  📚 Logic Reference — Concepts in play this session
                </summary>
                <div className="px-4 pb-4 space-y-2">
                  {scenarioData.logic_reference.map((item, i) => (
                    <div key={i} className="text-sm">
                      <span className="font-semibold text-amber-900">{item.concept}:</span>{" "}
                      <span className="text-amber-800">{item.definition}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}

            <div>
              <label className="block font-semibold text-slate-900 mb-2 text-sm">Your Analysis</label>
              <Textarea
                value={userAnalysis}
                onChange={e => setUserAnalysis(e.target.value)}
                placeholder="Write your complete analysis here. Identify every logical element you can find — name it, explain where it appears, and explain why it matters."
                className="min-h-[180px] text-sm"
              />
              <p className="text-xs text-slate-400 mt-1">{userAnalysis.length} characters</p>
            </div>

            <Button onClick={submitAnalysis} disabled={userAnalysis.trim().length < 30}
              className="w-full bg-gradient-to-r from-blue-500 to-cyan-600 text-white">
              <Send className="w-4 h-4 mr-2" />
              Submit Analysis
            </Button>
          </motion.div>
        )}

        {/* ANALYZING */}
        {step === STEPS.ANALYZING && (
          <motion.div key="analyzing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center gap-4 p-8 text-center">
            <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
            <p className="font-semibold text-slate-700">Evaluating your analysis…</p>
            <p className="text-sm text-slate-400">Running a complete logic audit — this may take a moment</p>
          </motion.div>
        )}

        {/* EVALUATED — show results + recommendation */}
        {step === STEPS.EVALUATED && evaluationData && (
          <motion.div key="evaluated" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex flex-col gap-4 p-4 overflow-y-auto">
            <h2 className="text-xl font-bold text-slate-900">Logic Audit Results</h2>

            {/* Score table */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3">Scores</h3>
                <div className="space-y-2">
                  {[
                    { label: "Identification", score: evaluationData.score_identification },
                    { label: "Naming & Classification", score: evaluationData.score_naming },
                    { label: "Explanation Quality", score: evaluationData.score_explanation },
                    { label: "Reasoning Quality", score: evaluationData.score_reasoning },
                  ].map(({ label, score }) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">{label}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full"
                            style={{ width: `${(score / 25) * 100}%` }} />
                        </div>
                        <span className={`text-sm font-bold w-10 text-right ${scoreColor(score)}`}>{score}/25</span>
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 border-t flex items-center justify-between font-bold">
                    <span>Total</span>
                    <span className={`text-lg ${scoreColor(evaluationData.total_score, 100)}`}>
                      {evaluationData.total_score}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 text-center">{evaluationData.performance_band}</p>
                </div>
              </CardContent>
            </Card>

            {/* Difficulty recommendation card */}
            <Card className={`border-2 ${
              evaluationData.difficulty_recommendation === "ADVANCE" ? "border-green-400 bg-green-50" :
              evaluationData.difficulty_recommendation === "STEP DOWN" ? "border-orange-400 bg-orange-50" :
              "border-blue-400 bg-blue-50"
            }`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  {evaluationData.difficulty_recommendation === "ADVANCE" && <ArrowUp className="w-5 h-5 text-green-600" />}
                  {evaluationData.difficulty_recommendation === "STEP DOWN" && <ArrowDown className="w-5 h-5 text-orange-600" />}
                  {evaluationData.difficulty_recommendation === "STAY" && <Minus className="w-5 h-5 text-blue-600" />}
                  <span className={`font-bold text-lg ${
                    evaluationData.difficulty_recommendation === "ADVANCE" ? "text-green-700" :
                    evaluationData.difficulty_recommendation === "STEP DOWN" ? "text-orange-700" :
                    "text-blue-700"
                  }`}>
                    Recommendation: {evaluationData.difficulty_recommendation}
                  </span>
                </div>
                <p className="text-sm text-slate-700 mb-3">{evaluationData.recommendation_reason}</p>
                {evaluationData.focus_next_session && (
                  <p className="text-xs text-slate-500 mb-3">
                    <strong>Focus next session:</strong> {evaluationData.focus_next_session}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleRecommendation(true)}
                    className="flex-1 bg-slate-800 text-white text-xs">
                    Accept recommendation
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleRecommendation(false)}
                    className="flex-1 text-xs">
                    Stay at current level
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Full evaluation */}
            <details className="bg-white rounded-xl border">
              <summary className="p-4 font-semibold text-slate-800 cursor-pointer text-sm">
                Part 1 — Logic Audit of the Scenario
              </summary>
              <div className="px-4 pb-4 prose prose-sm max-w-none text-slate-700">
                <ReactMarkdown>{evaluationData.part1_scenario_audit}</ReactMarkdown>
              </div>
            </details>

            <details className="bg-white rounded-xl border">
              <summary className="p-4 font-semibold text-slate-800 cursor-pointer text-sm">
                Part 2 — Audit of Your Reasoning
              </summary>
              <div className="px-4 pb-4 prose prose-sm max-w-none text-slate-700">
                <ReactMarkdown>{evaluationData.part2_user_audit}</ReactMarkdown>
              </div>
            </details>

            {evaluationData.part5_teaching_summary && (
              <div className="bg-purple-50 rounded-xl border border-purple-200 p-4">
                <h3 className="font-semibold text-purple-900 mb-2 text-sm">Teaching Summary</h3>
                <p className="text-sm text-purple-800">{evaluationData.part5_teaching_summary}</p>
              </div>
            )}
          </motion.div>
        )}

        {/* RECONSTRUCTING — user writes their reconstruction before seeing ideal */}
        {step === STEPS.RECONSTRUCTING && (
          <motion.div key="reconstructing" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex flex-col gap-4 p-4 overflow-y-auto">
            <div className="bg-indigo-50 rounded-xl border border-indigo-200 p-4">
              <h3 className="font-semibold text-indigo-900 mb-2">Before seeing the ideal reconstruction — write your own.</h3>
              <p className="text-sm text-indigo-700">
                Based on what the evaluation taught you, how should the reasoning in this scenario have been structured? Write it out. Then click Show Ideal Reconstruction.
              </p>
            </div>
            <Textarea
              value={userReconstruction}
              onChange={e => setUserReconstruction(e.target.value)}
              placeholder="Write your reconstructed argument here..."
              className="min-h-[180px] text-sm"
            />
            <p className="text-xs text-slate-400">{userReconstruction.length} / 50 characters minimum</p>
            <Button
              onClick={revealIdeal}
              disabled={userReconstruction.length < 50}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
              <Eye className="w-4 h-4 mr-2" />
              Show Ideal Reconstruction
            </Button>
          </motion.div>
        )}

        {/* REVEALING */}
        {step === STEPS.REVEALING && (
          <motion.div key="revealing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center gap-4 p-8 text-center">
            <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
            <p className="font-semibold text-slate-700">Generating ideal reconstruction…</p>
          </motion.div>
        )}

        {/* COMPLETE — show ideal reconstruction */}
        {step === STEPS.COMPLETE && idealData && (
          <motion.div key="complete" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex flex-col gap-4 p-4 overflow-y-auto">
            <h2 className="text-xl font-bold text-slate-900">Ideal Reconstruction</h2>

            <div className="bg-green-50 rounded-xl border border-green-200 p-4">
              <h3 className="font-semibold text-green-900 mb-1 text-sm">Overview</h3>
              <p className="text-sm text-green-800">{idealData.overview}</p>
            </div>

            <details className="bg-white rounded-xl border" open>
              <summary className="p-4 font-semibold text-slate-800 cursor-pointer text-sm">
                The Reconstructed Argument — Ideal Form
              </summary>
              <div className="px-4 pb-4 prose prose-sm max-w-none text-slate-700">
                <ReactMarkdown>{idealData.reconstructed_argument}</ReactMarkdown>
              </div>
            </details>

            <details className="bg-white rounded-xl border">
              <summary className="p-4 font-semibold text-slate-800 cursor-pointer text-sm">
                Complete Logic Audit — Ideal Version
              </summary>
              <div className="px-4 pb-4 prose prose-sm max-w-none text-slate-700">
                <ReactMarkdown>{idealData.complete_audit}</ReactMarkdown>
              </div>
            </details>

            <div className="bg-slate-50 rounded-xl border p-4">
              <h3 className="font-semibold text-slate-900 mb-1 text-sm">What Makes This Argument Sound</h3>
              <p className="text-sm text-slate-700">{idealData.what_makes_it_sound}</p>
            </div>

            {idealData.concepts_to_carry && idealData.concepts_to_carry.length > 0 && (
              <div className="bg-blue-50 rounded-xl border border-blue-200 p-4">
                <h3 className="font-semibold text-blue-900 mb-3 text-sm">Concepts to Carry Forward</h3>
                <div className="space-y-2">
                  {idealData.concepts_to_carry.map((c, i) => (
                    <div key={i} className="text-sm">
                      <span className="font-semibold text-blue-900">{c.concept}:</span>{" "}
                      <span className="text-blue-800">{c.principle}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {idealData.memory_anchors && idealData.memory_anchors.length > 0 && (
              <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
                <h3 className="font-semibold text-amber-900 mb-3 text-sm">Memory Anchors — Same concept, different domain</h3>
                <div className="space-y-2">
                  {idealData.memory_anchors.map((a, i) => (
                    <div key={i} className="text-sm">
                      <span className="font-semibold text-amber-900">{a.concept}:</span>{" "}
                      <span className="text-amber-800">{a.example}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button onClick={onClose} className="w-full bg-slate-800 text-white">
              <BookOpen className="w-4 h-4 mr-2" />
              Session Complete
            </Button>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}