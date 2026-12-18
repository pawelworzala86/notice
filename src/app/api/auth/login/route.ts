import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { createSession, SESSION_COOKIE, verifyPassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  const db = await getDatabase();
  if (!db) {
    return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  }
  const user = await db.collection("users").findOne({ email });
  if (!user || typeof user.passwordHash !== "string" || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Nieprawidłowy e-mail lub hasło." }, { status: 401 });
  }

  const sessionId = await createSession(user._id);
  if (!sessionId) {
    return NextResponse.json({ error: "Nie udało się utworzyć sesji." }, { status: 503 });
  }
  const response = NextResponse.json({
    user: {
      _id: user._id.toString(),
      email: String(user.email),
      role: user.role === "super_admin" ? "super_admin" : "user",
      phone: typeof user.phone === "string" ? user.phone : undefined,
      phoneVisible: Boolean(user.phoneVisible),
    },
  });
  response.cookies.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return response;
}
