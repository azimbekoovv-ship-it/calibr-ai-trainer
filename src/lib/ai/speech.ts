import { isGeminiConfigured, transcribeWithGemini } from "./gemini";
import { isGroqConfigured, transcribeWithGroqWhisper } from "./groq";
import { AINotConfiguredError, type AIProviderName } from "./router";

export async function transcribeAudioBuffer(options: {
  audioBuffer: Buffer;
  filename: string;
  mimeType: string;
  language?: string;
}): Promise<{ text: string; provider: AIProviderName; model: string }> {
  const attempts: AIProviderName[] = [];
  if (isGroqConfigured()) attempts.push("groq");
  if (isGeminiConfigured()) attempts.push("gemini");

  if (attempts.length === 0) {
    throw new AINotConfiguredError();
  }

  let lastError: unknown = null;
  for (const provider of attempts) {
    try {
      if (provider === "groq") {
        const res = await transcribeWithGroqWhisper(options);
        return { ...res, provider: "groq" };
      }
      const res = await transcribeWithGemini({
        audioBuffer: options.audioBuffer,
        mimeType: options.mimeType,
        language: options.language,
      });
      return { ...res, provider: "gemini" };
    } catch (error) {
      console.warn(`[Speech] ${provider} transcription failed:`, error instanceof Error ? error.message : error);
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Speech transcription failed on all providers.");
}
