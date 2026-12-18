import { scryptSync, randomBytes, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import type { ObjectId } from "mongodb";
import { getDatabase } from "./mongodb";

export const SESSION_COOKIE = "notice_session";

export type AppUser = {
  _id: string;
  email: string;
  role: "super_admin" | "user";
  phone?: string;
  phoneVisible: boolean;
};

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [algorithm, salt, expected] = stored.split(":");
  if (algorithm !== "scrypt" || !salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  return expectedBuffer.length === actual.length && timingSafeEqual(expectedBuffer, actual);
}

export async function createSession(userId: ObjectId | string) {
  const db = await getDatabase();
  if (!db) return null;
  const sessionId = randomBytes(32).toString("base64url");
  await db.collection("sessions").insertOne({
    sessionId,
    userId: typeof userId === "string" ? userId : userId.toString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
  await db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  return sessionId;
}

export async function deleteSession(request: NextRequest) {
  const db = await getDatabase();
  const sessionId = request.cookies.get(SESSION_COOKIE)?.value;
  if (db && sessionId) await db.collection("sessions").deleteMany({ sessionId });
}

export async function getCurrentUser(request: NextRequest): Promise<AppUser | null> {
  const db = await getDatabase();
  const sessionId = request.cookies.get(SESSION_COOKIE)?.value;
  if (!db || !sessionId) return null;

  const session = await db.collection("sessions").findOne({
    sessionId,
    expiresAt: { $gt: new Date() },
  });
  if (!session) return null;

  const { ObjectId } = await import("mongodb");
  let user;
  try {
    user = await db.collection("users").findOne({ _id: new ObjectId(String(session.userId)) });
  } catch {
    return null;
  }
  if (!user) return null;

  return {
    _id: user._id.toString(),
    email: String(user.email),
    role: user.role === "super_admin" ? "super_admin" : "user",
    phone: typeof user.phone === "string" ? user.phone : undefined,
    phoneVisible: Boolean(user.phoneVisible),
  };
}
