import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { createSession, hashPassword, SESSION_COOKIE } from "@/lib/auth";
import { registerSchema } from "@/types/auth";

/**
 * OpenAPI:
 * POST /api/auth/register
 * Summary: Utwórz konto i sesję; pierwsze konto otrzymuje rolę super_admin.
 * Request body: application/json RegisterRequest { email, password, phone?, phoneVisible? }
 * Responses: 200 SessionUser; 400 InvalidRequest; 409 EmailExists; 503 DatabaseUnavailable
 */

export async function POST(request: NextRequest) {
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Podaj poprawny e-mail i hasło o długości co najmniej 8 znaków." }, { status: 400 });
  }
  const { email, password, phone = "", phoneVisible = false } = parsed.data;

  const db = await getDatabase();
  if (!db) {
    return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  }
  await db.collection("users").createIndex({ email: 1 }, { unique: true });

  if (await db.collection("users").findOne({ email })) {
    return NextResponse.json({ error: "Konto o tym adresie e-mail już istnieje." }, { status: 409 });
  }

  const userCount = await db.collection("users").countDocuments();
  const result = await db.collection("users").insertOne({
    email,
    passwordHash: hashPassword(password),
    role: userCount === 0 ? "super_admin" : "user",
    phone: phone || undefined,
    phoneVisible,
    createdAt: new Date(),
  });
  const sessionId = await createSession(result.insertedId);
  if (!sessionId) {
    return NextResponse.json({ error: "Nie udało się utworzyć sesji." }, { status: 503 });
  }

  const response = NextResponse.json({
    user: {
      _id: result.insertedId.toString(),
      email,
      role: userCount === 0 ? "super_admin" : "user",
      phone: phone || undefined,
      phoneVisible,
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
