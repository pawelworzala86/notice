import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import { accountSettingsSchema } from "@/types/account";

/**
 * OpenAPI:
 * PATCH /api/account
 * Request body: application/json { phone?: string, phoneVisible: boolean }
 * Responses: 200 AppUser; 401 Unauthorized; 503 DatabaseUnavailable
 */

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Nie jesteś zalogowany." }, { status: 401 });

  const parsed = accountSettingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Nieprawidłowe ustawienia." }, { status: 400 });
  const { phone = "", phoneVisible } = parsed.data;
  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });

  const { ObjectId } = await import("mongodb");
  await db.collection("users").updateOne(
    { _id: new ObjectId(user._id) },
    phone
      ? { $set: { phone, phoneVisible } }
      : { $unset: { phone: "" }, $set: { phoneVisible } },
  );
  await db.collection("listings").updateMany(
    { ownerId: user._id },
    phoneVisible && phone
      ? { $set: { ownerEmail: user.email, ownerPhone: phone } }
      : { $set: { ownerEmail: user.email }, $unset: { ownerPhone: "" } },
  );

  return NextResponse.json({
    user: { ...user, phone: phone || undefined, phoneVisible },
  });
}
