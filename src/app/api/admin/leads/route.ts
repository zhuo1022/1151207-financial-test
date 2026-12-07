import type { NextRequest } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { resultTypes } from "@/data/questions";
import { LeadModel } from "@/models/Lead";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export type AdminLeadItem = {
  email: string;
  resulttype: string;
  resultName: string; // 例如「穩健型」，代號對不到時顯示代號本身
  createdAt: string; // ISO 時間字串
};

export type AdminLeadsResponse = {
  status: "success";
  items: AdminLeadItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

function errorResponse(httpStatus: number, message: string) {
  return Response.json({ status: "error", message }, { status: httpStatus });
}

/** 把網址參數轉成正整數，不合法就用預設值 */
function toPositiveInt(value: string | null, fallback: number) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

// GET /api/admin/leads?page=1&limit=20
export async function GET(request: NextRequest) {
  // 1. 後端驗證登入憑證：沒有合法 JWT 一律 401，不回任何資料
  const admin = await getCurrentAdmin();
  if (!admin) {
    return errorResponse(401, "未登入或登入已過期，請重新登入");
  }

  // 2. 分頁參數
  const params = request.nextUrl.searchParams;
  const limit = Math.min(toPositiveInt(params.get("limit"), DEFAULT_LIMIT), MAX_LIMIT);
  const page = toPositiveInt(params.get("page"), 1);

  try {
    await connectDB();
  } catch (error) {
    console.error("[api/admin/leads] 資料庫連線失敗：", error);
    return errorResponse(503, "無法連線到資料庫，請稍後再試");
  }

  try {
    const [total, docs] = await Promise.all([
      LeadModel.countDocuments(),
      LeadModel.find({}, { email: 1, resulttype: 1, createdAt: 1 })
        .sort({ createdAt: -1 }) // 最新的在前
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const nameByCode = new Map(resultTypes.map((t) => [t.code, t.name]));

    return Response.json({
      status: "success",
      items: docs.map((d) => ({
        email: d.email,
        resulttype: d.resulttype ?? "",
        resultName: nameByCode.get(d.resulttype ?? "") ?? d.resulttype ?? "",
        createdAt: new Date(d.createdAt).toISOString(),
      })),
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    } satisfies AdminLeadsResponse);
  } catch (error) {
    console.error("[api/admin/leads] 查詢失敗：", error);
    return errorResponse(500, `查詢名單失敗：${error instanceof Error ? error.message : String(error)}`);
  }
}
