import * as XLSX from "xlsx";
import { getCurrentAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";

const TIME_ZONE = "Asia/Taipei";

function errorResponse(httpStatus: number, message: string) {
  return Response.json({ status: "error", message }, { status: httpStatus });
}

/** 台北時間的各個欄位 */
function taipeiParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { y: get("year"), m: get("month"), d: get("day"), hh: get("hour"), mm: get("minute"), ss: get("second") };
}

/** 2026-12-07 18:34:14（台北時間，可直接排序） */
function formatTime(date: Date) {
  const t = taipeiParts(date);
  return `${t.y}-${t.m}-${t.d} ${t.hh}:${t.mm}:${t.ss}`;
}

// GET /api/admin/leads/export：下載全部名單的 Excel
export async function GET() {
  // 1. 後端驗證登入憑證
  const admin = await getCurrentAdmin();
  if (!admin) {
    return errorResponse(401, "未登入或登入已過期，請重新登入");
  }

  try {
    await connectDB();
  } catch (error) {
    console.error("[api/admin/leads/export] 資料庫連線失敗：", error);
    return errorResponse(503, "無法連線到資料庫，請稍後再試");
  }

  try {
    // 2. 撈全部名單（最新在前）
    const docs = await LeadModel.find({}, { email: 1, resulttype: 1, createdAt: 1 })
      .sort({ createdAt: -1 })
      .lean();

    if (docs.length === 0) {
      return errorResponse(404, "目前沒有名單可以下載");
    }

    // 3. 組 Excel（全部以文字儲存格寫入，Excel 不會把內容當公式執行）
    const rows = [
      ["Email", "風格代號", "填答時間"],
      ...docs.map((d) => [d.email, d.resulttype ?? "", formatTime(new Date(d.createdAt))]),
    ];
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet["!cols"] = [{ wch: 32 }, { wch: 14 }, { wch: 20 }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "名單");
    const buffer: Buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    // 4. 檔名用台北日期
    const t = taipeiParts(new Date());
    const filename = `leads-${t.y}-${t.m}-${t.d}.xlsx`;

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[api/admin/leads/export] 產生 Excel 失敗：", error);
    return errorResponse(500, `產生 Excel 失敗：${error instanceof Error ? error.message : String(error)}`);
  }
}
