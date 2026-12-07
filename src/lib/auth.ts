import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "admin_token";
export const SESSION_SECONDS = 60 * 60 * 24; // 登入有效 1 天

export type AdminSession = { adminId: string; email: string };

/** 讀取 JWT_SECRET；沒設定或太短就丟錯，避免用弱密鑰簽 token */
function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("缺少環境變數 JWT_SECRET，請在 .env.local 中設定");
  }
  if (secret.length < 32) {
    throw new Error("JWT_SECRET 太短，至少需要 32 個字元");
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(session: AdminSession): Promise<string> {
  return new SignJWT({ email: session.email, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.adminId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(getSecret());
}

/** 驗證 token；簽章錯誤、過期、格式不對都回傳 null */
export async function verifyAdminToken(token: string | undefined): Promise<AdminSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    if (payload.role !== "admin" || !payload.sub || typeof payload.email !== "string") {
      return null;
    }
    return { adminId: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

/** 在 Server Component / Route Handler 中取得目前登入的管理員，沒登入回傳 null */
export async function getCurrentAdmin(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  return verifyAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
}

export const adminCookieOptions = {
  httpOnly: true, // JavaScript 讀不到，防 XSS 偷 token
  secure: process.env.NODE_ENV === "production", // 正式環境只走 HTTPS
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_SECONDS,
};
