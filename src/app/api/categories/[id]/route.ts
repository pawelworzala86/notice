import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });

  const body = await request.json().catch(() => null) as { name?: unknown; options?: unknown } | null;
  if (!body || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "Podaj nazwę grupy." }, { status: 400 });
  }
  if (!Array.isArray(body.options)) {
    return NextResponse.json({ error: "Dodaj co najmniej jedną opcję." }, { status: 400 });
  }

  const name = body.name.trim();
  const options = [...new Set(body.options
    .filter((option): option is string => typeof option === "string")
    .map((option) => option.trim())
    .filter(Boolean))];
  if (!options.length) return NextResponse.json({ error: "Dodaj co najmniej jedną opcję." }, { status: 400 });

  const duplicate = await db.collection("category_groups").findOne({
    _id: { $ne: new ObjectId(id) },
    name,
  });
  if (duplicate) return NextResponse.json({ error: "Grupa o tej nazwie już istnieje." }, { status: 409 });

  await db.collection("category_groups").updateOne(
    { _id: new ObjectId(id) },
    { $set: { name, options } }
  );
  return NextResponse.json({ _id: id, name, options });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });

  await db.collection("category_groups").deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ success: true });
}
