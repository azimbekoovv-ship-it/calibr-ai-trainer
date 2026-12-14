import { GoogleGenAI } from "@google/genai";

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

export function getGeminiModel(fast = false): string {
  if (fast) {
    return process.env.GEMINI_FAST_MODEL?.trim() || "gemini-3.5-flash-lite";
  }
  return process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
}

function getClient(apiVersion?: "v1" | "v1beta") {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { httpOptions: { apiVersion } } : {}),
  });
}

export async function callGeminiText(options: {
  systemInstruction: string;
  userPrompt: string;
  fast?: boolean;
  maxOutputTokens?: number;
  jsonMode?: boolean;
}): Promise<{ text: string; model: string }> {
  const model = getGeminiModel(options.fast);
  const ai = getClient();

  const systemText = options.jsonMode
    ? `${options.systemInstruction}\n\nСТРОГОЕ ПРАВИЛО ВЫВОДА: Верни ТОЛЬКО валидный JSON-объект без markdown-блоков, комментариев и пояснительного текста вокруг.`
    : options.systemInstruction;

  const interaction = await ai.interactions.create({
    model,
    system_instruction: systemText,
    input: options.userPrompt,
    store: false,
    generation_config: {
      max_output_tokens: options.maxOutputTokens ?? 2800,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error(`Gemini (${model}) returned empty output.`);
  }

  return { text, model };
}

export async function transcribeWithGemini(options: {
  audioBuffer: Buffer;
  mimeType: string;
  language?: string;
}): Promise<{ text: string; model: string }> {
  const model = "gemini-4-hydrogen";
  const ai = getClient();
  const base64 = options.audioBuffer.toString("base64");
  const langHint = options.language === "en-US" ? "English" : "Russian";

  const interaction = await ai.interactions.create({
    model,
    store: false,
    input: [
      {
        type: "audio",
        data: base64,
        mime_type: options.mimeType,
      },
      {
        type: "text",
        text: `Transcribe the spoken audio accurately in ${langHint}. Return ONLY the verbatim cleaned transcript text without any quotes, timestamps, or commentary.`,
      },
    ],
    generation_config: {
      max_output_tokens: 1200,
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error("Gemini audio transcription returned empty text.");
  }
  return { text, model };
}
