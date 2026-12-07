import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import { ADMIN_COOKIE, adminCookieOptions, signAdminToken } from "@/lib/auth";
import { AdminModel } from "@/models/Admin";

// 帳號不存在時也跑一次 bcrypt 比對，讓回應時間一致，避免被用來試探哪個 Email 是管理員
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 12);

function errorResponse(httpStatus: number, message: string) {
  return Response.json({ status: "error", message }, { status: httpStatus });
}

// POST /api/admin/login
// Body: { "email": "...", "password": "..." }
export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "請求內容不是有效的 JSON");
  }

  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) {
    return errorResponse(400, "請輸入 Email 和密碼");
  }
  // bcrypt 只看前 72 bytes，太長的直接擋掉
  if (email.length > 254 || Buffer.byteLength(password) > 72) {
    return errorResponse(401, "Email 或密碼錯誤");
  }

  try {
    await connectDB();
  } catch (error) {
    console.error("[api/admin/login] 資料庫連線失敗：", error);
    return errorResponse(503, "無法連線到資料庫，請稍後再試");
  }

  const admin = await AdminModel.findOne({ email }).select("+passwordHash").lean();
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok) {
    // 不說是 Email 錯還是密碼錯
    return errorResponse(401, "Email 或密碼錯誤");
  }

  let token: string;
  try {
    token = await signAdminToken({ adminId: String(admin._id), email: admin.email });
  } catch (error) {
    console.error("[api/admin/login] 簽發 token 失敗：", error);
    return errorResponse(500, error instanceof Error ? error.message : "簽發登入憑證失敗");
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, token, adminCookieOptions);

  return Response.json({ status: "success", email: admin.email });
}
