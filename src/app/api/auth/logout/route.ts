import { NextRequest, NextResponse } from "next/server";
import { deleteSession, SESSION_COOKIE } from "@/lib/auth";

/**
 * OpenAPI:
 * POST /api/auth/logout
 * Responses: 200 { ok: true }
 */

export async function POST(request: NextRequest) {
  await deleteSession(request);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
