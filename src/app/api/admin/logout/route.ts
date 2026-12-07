import { cookies } from "next/headers";
import { ADMIN_COOKIE } from "@/lib/auth";

// POST /api/admin/logout
export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
  return Response.json({ status: "success" });
}
