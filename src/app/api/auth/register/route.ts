import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { createSession, hashPassword, SESSION_COOKIE } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as {
    email?: unknown;
    password?: unknown;
    phone?: unknown;
    phoneVisible?: unknown;
  } | null;

  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const phoneVisible = body?.phoneVisible === true;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Podaj poprawny adres e-mail." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Hasło musi mieć co najmniej 8 znaków." }, { status: 400 });
  }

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
