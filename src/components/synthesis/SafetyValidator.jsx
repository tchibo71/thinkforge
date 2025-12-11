import { base44 } from "@/api/base44Client";

const UNSAFE_KEYWORDS = [
  'weapon', 'explosive', 'bomb', 'terrorism', 'illegal drug', 'money laundering',
  'hack', 'exploit', 'breach security', 'steal', 'fraud', 'scam', 'phishing',
  'violence', 'harm', 'abuse', 'trafficking', 'murder', 'assassination'
];

const ALTERNATIVE_SUGGESTIONS = {
  'weapon': 'Consider analyzing defensive security systems or safety equipment instead.',
  'explosive': 'Perhaps focus on controlled demolition safety protocols or fireworks regulations.',
  'illegal drug': 'Consider pharmaceutical supply chains or legal substance regulation systems.',
  'hack': 'Focus on ethical cybersecurity practices and penetration testing frameworks.',
  'fraud': 'Analyze fraud prevention systems and compliance frameworks instead.',
  'default': 'This content may be unsafe. Consider focusing on legal, ethical applications in your domain.'
};

export const validateContent = async (content) => {
  const lowerContent = content.toLowerCase();
  
  // Check for unsafe keywords
  for (const keyword of UNSAFE_KEYWORDS) {
    if (lowerContent.includes(keyword)) {
      return {
        safe: false,
        keyword: keyword,
        suggestion: ALTERNATIVE_SUGGESTIONS[keyword] || ALTERNATIVE_SUGGESTIONS.default
      };
    }
  }

  // Advanced AI-based safety check for edge cases
  try {
    const prompt = `Analyze if this content relates to illegal, harmful, or dangerous activities. Return JSON with {safe: boolean, reason: string}.

Content: "${content.substring(0, 500)}"

Consider unsafe: weapons, explosives, illegal drugs, hacking for harm, fraud, violence, trafficking.
Consider safe: legal business, engineering, healthcare, education, security research, defense systems.`;

    const response = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          safe: { type: "boolean" },
          reason: { type: "string" }
        }
      }
    });

    if (!response.safe) {
      return {
        safe: false,
        keyword: 'ai_detected',
        suggestion: ALTERNATIVE_SUGGESTIONS.default,
        reason: response.reason
      };
    }
  } catch (error) {
    console.error('Safety validation error:', error);
  }

  return { safe: true };
};

export const validateDataset = async (dataset) => {
  const allContent = dataset.map(item => item.content || item.fact || '').join(' ');
  return validateContent(allContent);
};