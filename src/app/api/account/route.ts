import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Nie jesteś zalogowany." }, { status: 401 });

  const body = await request.json().catch(() => null) as { phone?: unknown; phoneVisible?: unknown } | null;
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const phoneVisible = body?.phoneVisible === true;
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
