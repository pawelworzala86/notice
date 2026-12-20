import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { createSession, SESSION_COOKIE, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/types/auth";

/**
 * OpenAPI:
 * POST /api/auth/login
 * Summary: Zaloguj użytkownika i utwórz sesję cookie.
 * Request body: application/json LoginRequest { email: string, password: string }
 * Responses: 200 SessionUser; 400 InvalidRequest; 401 InvalidCredentials; 503 DatabaseUnavailable
 */

export async function POST(request: NextRequest) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Nieprawidłowy e-mail lub hasło." }, { status: 400 });
  const { email, password } = parsed.data;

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
