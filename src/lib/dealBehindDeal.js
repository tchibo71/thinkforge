// The "Real Deal" protocol: single source of truth for its steps and level rules
import { LEVELS, normalizeLevel } from "@/lib/levels";

export const DEAL_TYPE = "deal_behind_deal";

export const DEAL_STEPS = [
  {
    number: 1,
    label: "Surface Deal",
    feedbackKey: "surface_deal",
    prompt: "What does this appear to be about?",
    hint: "One sentence. Say what everyone in the room would say it is.",
    fields: [{ key: "surface_deal", placeholder: "On the surface, this is about..." }],
  },
  {
    number: 2,
    label: "Real Deal",
    feedbackKey: "real_deal",
    prompt: "What is actually being exchanged, tested, extracted, or decided?",
    hint: "Look past the stated purpose. If your answer matches Step 1, keep digging.",
    fields: [{ key: "real_deal", placeholder: "What is really happening is..." }],
  },
  {
    number: 3,
    label: "Incentive Map",
    feedbackKey: "incentives",
    prompt: "Who is paid or punished for what, and what behavior does that make rational for each party?",
    hint: "List each party. Payment includes status, safety, time and approval, not only money.",
    fields: [{ key: "incentive_map", placeholder: "Party: rewarded for... punished for... so it is rational to..." }],
  },
  {
    number: 4,
    label: "And Then What? (×2)",
    feedbackKey: "second_order",
    prompt: "What happens immediately, and then what happens because of that?",
    hint: "Include at least one second-order effect: something caused by people reacting to the first consequence.",
    fields: [
      { key: "then_what_first", label: "Immediate consequence", placeholder: "First, this happens..." },
      { key: "then_what_second", label: "And then what?", placeholder: "Because of that, people respond by..." },
    ],
  },
  {
    number: 5,
    label: "Friction & Real Behavior",
    feedbackKey: "friction",
    prompt: "Given real human friction, what will people actually do?",
    hint: "Consider effort, attention, laziness, status, or having to walk back across a beach. Not what they should do.",
    fields: [{ key: "friction", placeholder: "In practice, most people will..." }],
  },
  {
    number: 6,
    label: "Action",
    feedbackKey: "action",
    prompt: "What would you do differently knowing the real deal?",
    hint: "One specific move. If nothing changes, you may not have found the real deal yet.",
    fields: [{ key: "action", placeholder: "Knowing this, I would..." }],
  },
];

const isFilled = (value) => !!value?.trim();

// Required through Intermediate I, optional from Intermediate II upward
export const isProtocolRequired = (level) =>
  LEVELS.indexOf(normalizeLevel(level)) < LEVELS.indexOf("intermediate_advanced");

export const isStepComplete = (step, responses) =>
  step.fields.every((field) => isFilled(responses[field.key]));

export const canSubmitDeal = (level, responses, analysis) =>
  isProtocolRequired(level)
    ? DEAL_STEPS.every((step) => isStepComplete(step, responses))
    : isFilled(analysis) || Object.values(responses).some(isFilled);

// Readable text version, used for the saved answer and for evaluation
export const compileDealAnswer = (responses, analysis) => {
  const steps = DEAL_STEPS.map((step) => {
    const text = step.fields
      .map((field) => {
        const value = responses[field.key]?.trim() || "(left blank)";
        return field.label ? `${field.label}: ${value}` : value;
      })
      .join("\n");
    return `Step ${step.number}: ${step.label}\n${text}`;
  });
  return [...steps, `Additional analysis\n${analysis.trim() || "(left blank)"}`].join("\n\n");
};