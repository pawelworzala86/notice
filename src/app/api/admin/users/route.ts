import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";

/**
 * OpenAPI:
 * GET /api/admin/users
 * Responses: 200 UserPreview[]; 401 Unauthorized; 403 Forbidden; 503 DatabaseUnavailable
 */

export async function GET(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Nie jesteś zalogowany." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  const users = await db.collection("users").find().sort({ createdAt: 1 }).limit(500).toArray();
  return NextResponse.json(users.map((item) => ({
    _id: item._id.toString(),
    email: String(item.email),
    role: item.role === "super_admin" ? "super_admin" : "user",
    phone: typeof item.phone === "string" ? item.phone : undefined,
    phoneVisible: Boolean(item.phoneVisible),
    createdAt: item.createdAt instanceof Date ? item.createdAt.toISOString() : String(item.createdAt),
  })));
}
