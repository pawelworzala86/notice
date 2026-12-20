import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import { categoryGroupSchema } from "@/types/category";

/**
 * OpenAPI:
 * PATCH /api/categories/{id}
 * Request body: application/json { name: string, options: string[], icon?: string }
 * DELETE /api/categories/{id}
 * Responses: 200 Success or CategoryGroup; 400 InvalidId; 401 Unauthorized; 403 Forbidden; 409 Conflict
 */

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });

  const body = await request.json().catch(() => null);
  const parsed = categoryGroupSchema.pick({ name: true, options: true, icon: true }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Podaj nazwę i co najmniej jedną opcję." }, { status: 400 });
  }
  const name = parsed.data.name;
  const options = [...new Set(parsed.data.options)];
  const icon = parsed.data.icon ?? "";
  if (!options.length) return NextResponse.json({ error: "Dodaj co najmniej jedną opcję." }, { status: 400 });

  const duplicate = await db.collection("category_groups").findOne({
    _id: { $ne: new ObjectId(id) },
    name,
  });
  if (duplicate) return NextResponse.json({ error: "Grupa o tej nazwie już istnieje." }, { status: 409 });

  const existing = await db.collection("category_groups").findOne({ _id: new ObjectId(id) });
  if (!existing) return NextResponse.json({ error: "Nie znaleziono kategorii." }, { status: 404 });
  const previousName = typeof existing.name === "string" ? existing.name : "";

  await db.collection("category_groups").updateOne(
    { _id: new ObjectId(id) },
    { $set: { name, options, icon } }
  );
  if (previousName && previousName !== name) {
    await db.collection("listings").updateMany(
      { category: previousName },
      { $set: { category: name } }
    );
    await db.collection("listings").updateMany(
      { [`categories.${previousName}`]: { $exists: true } },
      { $rename: { [`categories.${previousName}`]: `categories.${name}` } }
    );
  }
  return NextResponse.json({ _id: id, name, options, icon });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });

  const existing = await db.collection("category_groups").findOne({ _id: new ObjectId(id) });
  if (!existing) return NextResponse.json({ error: "Nie znaleziono kategorii." }, { status: 404 });
  const name = typeof existing.name === "string" ? existing.name : "";

  await db.collection("category_groups").deleteOne({ _id: new ObjectId(id) });
  if (name) {
    await db.collection("listings").updateMany(
      { category: name },
      { $set: { category: "Bez kategorii" } }
    );
    await db.collection("listings").updateMany(
      { [`categories.${name}`]: { $exists: true } },
      { $unset: { [`categories.${name}`]: "" } }
    );
  }
  return NextResponse.json({ success: true });
}
