import OpenAI from "openai";

// 可在 .env.local 用 OPENAI_MODEL 換模型
export const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";

// 開發模式熱更新會重新載入模組，掛在 globalThis 上才能沿用同一個用戶端
const globalForOpenAI = globalThis as typeof globalThis & {
  openaiClient?: OpenAI;
};

/**
 * 取得 OpenAI 用戶端（單例）。只能在伺服器端使用，金鑰不會送到瀏覽器。
 * 沒有設定 OPENAI_API_KEY 時回傳 null，由呼叫端決定要回什麼錯誤。
 */
export function getOpenAI(): OpenAI | null {
  if (globalForOpenAI.openaiClient) return globalForOpenAI.openaiClient;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  globalForOpenAI.openaiClient = new OpenAI({ apiKey, timeout: 30_000, maxRetries: 1 });
  return globalForOpenAI.openaiClient;
}
