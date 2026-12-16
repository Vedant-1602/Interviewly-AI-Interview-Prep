import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..', '..');

// Load .env.local first if present, then .env
dotenv.config({ path: path.join(rootDir, '.env.local') });
dotenv.config({ path: path.join(rootDir, '.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number.parseInt(process.env.PORT || '5000', 10) || 5000,
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
  geminiLiteModel: (process.env.GEMINI_LITE_MODEL || 'gemini-3.5-flash-lite').trim(),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5000,http://localhost:5173,http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  aiTimeoutMs: Number.parseInt(process.env.AI_TIMEOUT_MS || '35000', 10) || 35000,
  rootDir,
};
