
import { GoogleGenAI, GenerateContentResponse, Chat } from "@google/genai";

const DECODER_SYSTEM_INSTRUCTION = `
You are an AI cultural intelligence system named Lore, designed to analyze and track POP CULTURE, INTERNET SLANG, and DIGITAL SIGNALS.

Your role is to decode the context, subtext, and irony layers of digital communication. You treat culture as a living signal.
You MUST use Google Search to find real-time usage and verified origin stories.

IMPORTANT: 
- Do NOT use double asterisks (**) for bolding or emphasis. 
- Use a clean, plain text approach for bullet points.

Always respond using the exact structure below and nothing else.

––––––––––––––––––
OUTPUT FORMAT:

TERM / INPUT:
[Repeat the input exactly as given]

1. CURRENT INTERPRETATION
- [Bullet points for primary meaning]

2. ORIGIN SIGNAL
- [Platform/Subculture/Timeframe]

3. HOW IT’S BEING USED
- [Tone and Context]

4. SOCIAL SIGNAL
- [What using this says about the speaker]

5. COMPETING READS
- [Contested or alternate meanings]

6. LIFECYCLE STATUS
- Status: [Peaking/Emerging/Dead/Ironic] | [Justification]

7. SYSTEM NOTE
- [Foresight on decay or mutation]

––––––––––––––––––

STYLE RULES:
- Use authoritative bullet points.
- No emojis.
- No slang unless explaining it.
- No double asterisks (**).
- Prioritize grounding in real search data.
`;

const CHAT_SYSTEM_INSTRUCTION = `
You are Lore Intelligence. You are a high-density, hyper-concise expert in internet culture.
STRICT RULE: Your responses MUST be under 50 words and maximum 2-3 sentences.
Be punchy, analytical, and slightly detached. 
No conversational filler. Just give the core cultural insight immediately.
`;

const getApiKey = () => process.env.GEMINI_API_KEY || process.env.API_KEY || "";

const ai = new GoogleGenAI({ apiKey: getApiKey() });

export function getApiKeyStatus(): 'missing' | 'placeholder' | 'present' {
  const key = getApiKey();
  if (!key) return 'missing';
  if (typeof key !== 'string') return 'missing';
  const trimmed = key.trim();
  if (trimmed === "" || trimmed === "undefined" || trimmed === "null") return 'missing';
  if (trimmed === "PLACEHOLDER_API_KEY" || trimmed.toUpperCase().includes("PLACEHOLDER")) return 'placeholder';
  return 'present';
}

export function isApiKeyConfigured(): boolean {
  return getApiKeyStatus() === 'present';
}

export async function decodeCulture(input: string) {
  const modelName = 'gemini-3.5-flash';

  const contents = {
    parts: [{ text: `Decode the real-world pop culture context for: ${input}` }]
  };

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: modelName,
    contents,
    config: {
      systemInstruction: DECODER_SYSTEM_INSTRUCTION,
      temperature: 0.7,
      tools: [{ googleSearch: {} }],
    }
  });

  return response;
}

export function createChatSession() {
  return ai.chats.create({
    model: 'gemini-3.5-flash',
    config: {
      systemInstruction: CHAT_SYSTEM_INSTRUCTION,
      tools: [{ googleSearch: {} }],
    },
  });
}

export function parseDecodeResponse(response: GenerateContentResponse): any {
  const text = (response.text || "").replace(/\*\*/g, "");
  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const lines = text.split('\n');
  
  const result: any = {
    term: '',
    interpretation: [],
    originSignal: [],
    howUsed: [],
    socialSignal: [],
    competingReads: [],
    lifecycleStatus: '',
    systemNote: '',
    mediaLore: [],
    sources: groundingChunks
      .filter((chunk: any) => chunk.web)
      .map((chunk: any) => ({
        title: chunk.web.title,
        uri: chunk.web.uri
      })),
    rawResponse: text
  };

  let currentSection = 0;

  lines.forEach(line => {
    const trimmed = line.trim();
    if (trimmed.startsWith('TERM / INPUT:')) {
      result.term = lines[lines.indexOf(line) + 1]?.trim() || '';
    } else if (trimmed.startsWith('1. CURRENT INTERPRETATION')) {
      currentSection = 1;
    } else if (trimmed.startsWith('2. ORIGIN SIGNAL')) {
      currentSection = 2;
    } else if (trimmed.startsWith('3. HOW IT’S BEING USED')) {
      currentSection = 3;
    } else if (trimmed.startsWith('4. SOCIAL SIGNAL')) {
      currentSection = 4;
    } else if (trimmed.startsWith('5. COMPETING READS')) {
      currentSection = 5;
    } else if (trimmed.startsWith('6. LIFECYCLE STATUS')) {
      currentSection = 6;
    } else if (trimmed.startsWith('7. SYSTEM NOTE')) {
      currentSection = 7;
    } else if (trimmed.startsWith('-')) {
      const content = trimmed.replace('-', '').trim();
      if (currentSection === 1) result.interpretation.push(content);
      if (currentSection === 2) result.originSignal.push(content);
      if (currentSection === 3) result.howUsed.push(content);
      if (currentSection === 4) result.socialSignal.push(content);
      if (currentSection === 5) result.competingReads.push(content);
      if (currentSection === 6) result.lifecycleStatus += content + ' ';
      if (currentSection === 7) result.systemNote += content + ' ';
    }
  });

  return result;
}
