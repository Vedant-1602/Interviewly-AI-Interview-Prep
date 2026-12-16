import { GoogleGenAI } from '@google/genai';
import { env } from './env.ts';

let clientInstance: GoogleGenAI | null = null;

export function isGeminiConfigured(): boolean {
  return Boolean(env.geminiApiKey && env.geminiApiKey !== 'your_api_key_here' && env.geminiApiKey !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) {
    return null;
  }
  if (!clientInstance) {
    clientInstance = new GoogleGenAI({
      apiKey: env.geminiApiKey,
    });
  }
  return clientInstance;
}

export function getGeminiModel(preferLite = false): string {
  return preferLite ? env.geminiLiteModel : env.geminiModel;
}
