import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { scoreAnswers, validateAnswers } from "@/lib/quiz";
import { LeadModel } from "@/models/Lead";

// 這支 API 不需要登入，任何人都能呼叫，所以所有欄位都要在伺服器端驗證

const MAX_EMAIL_LENGTH = 254;
const MAX_RESULT_LENGTH = 2000; // 分析本身 300 字以內，留一點餘裕，同時擋掉灌爆資料庫的請求
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ===== 回應格式 =====

export type SaveLeadSuccess = {
  status: "success";
  action: "created" | "updated"; // 新增或更新
  email: string;
};

export type SaveLeadErrorCode =
  | "INVALID_JSON"
  | "INVALID_EMAIL"
  | "INVALID_ANSWERS"
  | "INVALID_RESULT"
  | "INVALID_RESULTTYPE"
  | "MISSING_DB_URI"
  | "DB_CONNECTION_FAILED"
  | "DB_ERROR";

export type SaveLeadError = {
  status: "error";
  code: SaveLeadErrorCode;
  message: string;
};

export type SaveLeadResponse = SaveLeadSuccess | SaveLeadError;

function errorResponse(httpStatus: number, code: SaveLeadErrorCode, message: string) {
  return Response.json({ status: "error", code, message } satisfies SaveLeadError, {
    status: httpStatus,
  });
}

/** 寫入或更新（以 email 為準） */
async function upsertLead(data: {
  email: string;
  answers: string[];
  result: string;
  resulttype: string;
}) {
  const res = await LeadModel.findOneAndUpdate(
    { email: data.email },
    { $set: { answers: data.answers, result: data.result, resulttype: data.resulttype } },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
      includeResultMetadata: true,
    }
  );
  return res.lastErrorObject?.updatedExisting ? "updated" : "created";
}

// ===== POST /api/leads =====
// Body: { "email": "a@b.com", "answers": ["a", ...], "result": "分析全文", "resulttype": "steady" }

export async function POST(request: Request) {
  // 1. 解析 JSON
  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error();
    body = parsed;
  } catch {
    return errorResponse(400, "INVALID_JSON", "請求內容必須是 JSON 物件");
  }

  // 2. 驗證 email
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email) {
    return errorResponse(400, "INVALID_EMAIL", "請填寫 Email");
  }
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return errorResponse(400, "INVALID_EMAIL", `「${email.slice(0, 60)}」不是有效的 Email 格式`);
  }

  // 3. 驗證答案（和 /api/analyze 用同一套規則）
  const validated = validateAnswers(body.answers);
  if (!validated.ok) {
    return errorResponse(400, "INVALID_ANSWERS", validated.message);
  }

  // 4. 驗證分析全文
  const result = typeof body.result === "string" ? body.result.trim() : "";
  if (!result) {
    return errorResponse(400, "INVALID_RESULT", "缺少分析內容 result");
  }
  if ([...result].length > MAX_RESULT_LENGTH) {
    return errorResponse(400, "INVALID_RESULT", `分析內容太長，上限 ${MAX_RESULT_LENGTH} 字`);
  }

  // 5. 驗證風格代號：必須和答案算出來的結果一致，避免被亂填
  const { type } = scoreAnswers(validated.answered);
  if (body.resulttype !== type.code) {
    return errorResponse(
      400,
      "INVALID_RESULTTYPE",
      `resulttype「${String(body.resulttype)}」和答案計算出的結果「${type.code}」不一致`
    );
  }

  // 6. 連線資料庫
  try {
    await connectDB();
  } catch (error) {
    console.error("[api/leads] 資料庫連線失敗：", error);
    if (!process.env.MONGODB_URI) {
      return errorResponse(500, "MISSING_DB_URI", "伺服器尚未設定 MONGODB_URI，請在 .env.local 中加入");
    }
    return errorResponse(
      503,
      "DB_CONNECTION_FAILED",
      "無法連線到資料庫，請確認 MONGODB_URI 的帳號密碼正確，且 MongoDB Atlas 的 IP 白名單允許這台伺服器"
    );
  }

  // 7. 寫入（同一個 email 就更新）
  const data = { email, answers: body.answers as string[], result, resulttype: type.code };
  try {
    let action: "created" | "updated";
    try {
      action = await upsertLead(data);
    } catch (error) {
      // 同一個 email 同時送出兩次時，兩個 upsert 可能都想新增而撞到唯一索引，重試一次就會變成更新
      if ((error as { code?: number }).code === 11000) {
        action = await upsertLead(data);
      } else {
        throw error;
      }
    }

    return Response.json({ status: "success", action, email } satisfies SaveLeadSuccess);
  } catch (error) {
    console.error("[api/leads] 寫入失敗：", error);
    const detail =
      error instanceof mongoose.Error.ValidationError
        ? Object.values(error.errors)
            .map((e) => e.message)
            .join("；")
        : error instanceof Error
          ? error.message
          : String(error);
    return errorResponse(500, "DB_ERROR", `資料寫入失敗：${detail}`);
  }
}
