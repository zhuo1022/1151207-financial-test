import OpenAI from "openai";
import { quizMeta } from "@/data/questions";
import { scoreAnswers, validateAnswers, type AnsweredQuestion } from "@/lib/quiz";
import type { ResultType } from "@/data/questions";
import { getOpenAI, OPENAI_MODEL as MODEL } from "@/lib/openai";

// 分析字數上限
const MAX_CHARS = 300;

// ===== 回應格式（前端也可以 import 這些型別） =====

export type AnalyzeSuccess = {
  status: "success";
  resulttype: string; // 風格代號，例如 "steady"
  resultName: string; // 例如 "穩健型"
  score: number;
  analysis: string; // 300 字以內的分析
};

export type AnalyzeErrorCode =
  | "INVALID_JSON"
  | "INVALID_ANSWERS"
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "QUOTA_EXCEEDED"
  | "RATE_LIMITED"
  | "MODEL_NOT_FOUND"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "OPENAI_ERROR"
  | "EMPTY_RESPONSE"
  | "UNKNOWN_ERROR";

export type AnalyzeError = {
  status: "error";
  code: AnalyzeErrorCode;
  message: string; // 給人看的錯誤原因
};

export type AnalyzeResponse = AnalyzeSuccess | AnalyzeError;

/** 前端用的三種狀態：等待中 / 成功 / 失敗 */
export type AnalyzeState = { status: "loading" } | AnalyzeResponse;

function errorResponse(httpStatus: number, code: AnalyzeErrorCode, message: string) {
  return Response.json({ status: "error", code, message } satisfies AnalyzeError, {
    status: httpStatus,
  });
}

// ===== Prompt =====

function buildPrompt(answered: AnsweredQuestion[], type: ResultType, score: number) {
  const answerLines = answered
    .map((a, i) => `${i + 1}. ${a.question}\n   回答：${a.answer}`)
    .join("\n");

  return `測驗主題：${quizMeta.title}
測驗結果：${type.name}（總分 ${score}，範圍 ${type.minScore}～${type.maxScore}）
類型說明：${type.summary}

使用者的作答：
${answerLines}`;
}

const INSTRUCTIONS = `你是一位親切專業的理財顧問。根據使用者的測驗作答，用繁體中文寫一段個人化分析。
要求：
- 全文 ${MAX_CHARS - 40} 字以內，一段或兩段文字，不要標題、不要條列、不要 Markdown
- 引用使用者的具體作答來說明他的理財性格，不要只重複類型說明
- 點出一個優點、一個需要注意的盲點，並給一個具體可行的建議
- 語氣溫暖正向，用「你」稱呼對方
- 不推薦特定個股或商品，不保證報酬`;

/** 萬一模型超過字數，從最後一個句號處截斷 */
function clampLength(text: string): string {
  // 統一換行符號（模型偶爾會回 \r 或 \r\n）
  const chars = [...text.trim().replace(/\r\n?/g, "\n")];
  if (chars.length <= MAX_CHARS) return chars.join("");

  const cut = chars.slice(0, MAX_CHARS).join("");
  const lastEnd = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("！"), cut.lastIndexOf("？"));
  return lastEnd > 0 ? cut.slice(0, lastEnd + 1) : cut;
}

/** 把 OpenAI 的錯誤轉成可讀的原因 */
function handleOpenAIError(error: unknown) {
  console.error("[api/analyze] OpenAI 呼叫失敗：", error);

  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return errorResponse(504, "TIMEOUT", "AI 回應逾時，請稍後再試一次");
  }
  if (error instanceof OpenAI.APIConnectionError) {
    return errorResponse(502, "NETWORK_ERROR", "無法連線到 OpenAI，請檢查伺服器的網路連線");
  }
  if (error instanceof OpenAI.AuthenticationError) {
    return errorResponse(500, "INVALID_API_KEY", "OPENAI_API_KEY 無效或已被撤銷，請確認金鑰是否正確");
  }
  if (error instanceof OpenAI.RateLimitError) {
    if (error.code === "insufficient_quota") {
      return errorResponse(503, "QUOTA_EXCEEDED", "OpenAI 帳戶額度不足，請到 OpenAI 後台確認付款方式或用量上限");
    }
    return errorResponse(429, "RATE_LIMITED", "目前請求太多，請稍等幾秒後再試");
  }
  if (error instanceof OpenAI.NotFoundError) {
    return errorResponse(500, "MODEL_NOT_FOUND", `找不到模型「${MODEL}」，或這把金鑰沒有使用權限`);
  }
  if (error instanceof OpenAI.APIError) {
    return errorResponse(
      502,
      "OPENAI_ERROR",
      `OpenAI 回傳錯誤（HTTP ${error.status ?? "未知"}）：${error.message}`
    );
  }
  return errorResponse(
    500,
    "UNKNOWN_ERROR",
    `發生未預期的錯誤：${error instanceof Error ? error.message : String(error)}`
  );
}

// ===== POST /api/analyze =====
// Body: { "answers": ["a", "c", "b", "d", "a", "b", "c", "d"] }  （依題目順序的選項 id）

export async function POST(request: Request) {
  // 1. 解析 JSON
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "INVALID_JSON", "請求內容不是有效的 JSON");
  }

  // 2. 驗證答案
  const answers = (body as { answers?: unknown } | null)?.answers;
  const validated = validateAnswers(answers);
  if (!validated.ok) {
    return errorResponse(400, "INVALID_ANSWERS", validated.message);
  }

  // 3. 計分，風格代號由分數決定，不交給 AI 判斷，結果才會穩定
  const { score, type } = scoreAnswers(validated.answered);

  // 4. 呼叫 OpenAI（金鑰只在伺服器端讀取）
  const client = getOpenAI();
  if (!client) {
    return errorResponse(500, "MISSING_API_KEY", "伺服器尚未設定 OPENAI_API_KEY，請在 .env.local 中加入");
  }

  try {
    const response = await client.responses.create({
      model: MODEL,
      instructions: INSTRUCTIONS,
      input: buildPrompt(validated.answered, type, score),
      max_output_tokens: 2000,
    });

    const text = response.output_text?.trim();
    if (!text) {
      const reason =
        response.status === "incomplete"
          ? `AI 回應不完整（${response.incomplete_details?.reason ?? "原因不明"}）`
          : "AI 沒有產生任何文字";
      return errorResponse(502, "EMPTY_RESPONSE", `${reason}，請再試一次`);
    }

    return Response.json({
      status: "success",
      resulttype: type.code,
      resultName: type.name,
      score,
      analysis: clampLength(text),
    } satisfies AnalyzeSuccess);
  } catch (error) {
    return handleOpenAIError(error);
  }
}
