import { getCurrentAdmin } from "@/lib/auth";

// GET /api/admin/me：查詢目前是否已登入
export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return Response.json({ loggedIn: false }, { status: 401 });
  }
  return Response.json({ loggedIn: true, email: admin.email });
}
