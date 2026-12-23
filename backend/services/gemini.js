const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const CANDIDATE_MODELS = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-flash-latest', 'gemini-pro-latest'];

/**
 * Parses raw Gemini JSON response string safely (stripping ```json blocks if present)
 */
const parseCleanJSON = (text) => {
  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json/, '').replace(/```$/, '').trim();
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```/, '').replace(/```$/, '').trim();
  }
  return JSON.parse(cleaned);
};

/**
 * Fallback contract parser if external AI network is unreachable
 */
const fallbackRuleBasedDraft = (sentence) => {
  // Extract all numbers from sentence (e.g. 40,000 or 40000 or ₹40,000)
  const numberMatches = sentence.match(/(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)/gi);
  let totalAmount = 0;
  
  if (numberMatches) {
    let maxNum = 0;
    for (const match of numberMatches) {
      const cleanNum = Number(match.replace(/[^\d.]/g, ''));
      if (cleanNum > maxNum) maxNum = cleanNum;
    }
    totalAmount = maxNum;
  }

  // Generate 3 logical phases (30% upfront, 40% milestone 1, 30% final)
  const phase1 = Math.round(totalAmount * 0.3) || Math.round(totalAmount / 3) || 1000;
  const phase2 = Math.round(totalAmount * 0.4) || Math.round(totalAmount / 3) || 1000;
  const phase3 = totalAmount > 0 ? (totalAmount - phase1 - phase2) : 1000;

  return {
    title: 'Professional Service Agreement',
    scope: `Scope of Deliverables:\n• ${sentence}\n• All milestones completed as per mutually agreed terms.`,
    totalAmount: totalAmount || (phase1 + phase2 + phase3),
    phases: [
      { seq: 1, label: 'Phase 1: Project Advance & Kickoff', amount: phase1, due_date_offset_days: 7 },
      { seq: 2, label: 'Phase 2: Core Milestone & Beta Review', amount: phase2, due_date_offset_days: 20 },
      { seq: 3, label: 'Phase 3: Final Delivery & Handover', amount: phase3, due_date_offset_days: 30 }
    ]
  };
};

/**
 * Parses a single sentence into a structured agreement draft using Gemini AI (with model fallback)
 */
const generateAgreementDraft = async (sentence) => {
  const prompt = `You are an expert legal contract assistant for MyCarePe Trust Infrastructure.
The user provided a single sentence describing a professional job/project:
"${sentence}"

Extract and structure the data into a JSON object with EXACTLY these keys:
{
  "title": "A short, executive title (e.g., Website Redesign Agreement)",
  "scope": "A detailed, professional plain-language scope of work text",
  "totalAmount": 40000,
  "phases": [
    { "seq": 1, "label": "Phase 1: Project Kickoff & Design Approval", "amount": 12000, "due_date_offset_days": 7 },
    { "seq": 2, "label": "Phase 2: Implementation & Beta Testing", "amount": 16000, "due_date_offset_days": 21 },
    { "seq": 3, "label": "Phase 3: Final Handover & Deployment", "amount": 12000, "due_date_offset_days": 30 }
  ]
}
Requirements:
1. Ensure phase amounts sum EXACTLY to totalAmount.
2. Return ONLY raw JSON. No markdown wrappers or explanation.`;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      console.log(`[Gemini] Attempting draft generation with model: ${modelName}`);
      const model = genAI.getGenerativeModel({ 
        model: modelName,
        generationConfig: {
          maxOutputTokens: 800,
          temperature: 0.2,
        }
      });
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const parsed = parseCleanJSON(text);
      if (parsed && parsed.title && parsed.scope) {
        console.log(`[Gemini] ✅ Successfully generated draft with ${modelName}`);
        return parsed;
      }
    } catch (err) {
      console.warn(`[Gemini] ⚠️ Model ${modelName} failed or unavailable: ${err.message}`);
    }
  }

  // If all AI models fail, return robust fallback rule-based draft
  console.log('[Gemini] ℹ️ Using fallback intelligent contract parser');
  return fallbackRuleBasedDraft(sentence);
};

/**
 * Refines an existing draft agreement based on conversation instruction from provider or client
 */
const refineAgreementDraft = async (currentDraft, instruction) => {
  const prompt = `You are a professional contract negotiation assistant for MyCarePe Trust Infrastructure.
Current Agreement:
${JSON.stringify(currentDraft)}

User Negotiation Instruction:
"${instruction}"

Update title, scope, totalAmount and milestone phases according to the instruction.
Return ONLY raw JSON with keys: title, scope, totalAmount, phases. Ensure phase amounts sum to totalAmount.`;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      console.log(`[Gemini] Attempting contract refinement with model: ${modelName}`);
      const model = genAI.getGenerativeModel({ 
        model: modelName,
        generationConfig: {
          maxOutputTokens: 800,
          temperature: 0.2,
        }
      });
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const parsed = parseCleanJSON(text);
      if (parsed && parsed.title && parsed.scope) {
        console.log(`[Gemini] ✅ Successfully refined contract with ${modelName}`);
        return parsed;
      }
    } catch (err) {
      console.warn(`[Gemini] ⚠️ Refine model ${modelName} failed: ${err.message}`);
    }
  }

  // Fallback: return current draft unchanged if AI refinement unavailable
  return currentDraft;
};

module.exports = { generateAgreementDraft, refineAgreementDraft };
