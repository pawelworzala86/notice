import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import type { CategoryGroup } from "@/types/listing";

export async function GET() {
  const db = await getDatabase();
  if (!db) return NextResponse.json([]);

  const documents = await db.collection("category_groups").find().sort({ createdAt: 1 }).limit(100).toArray();
  return NextResponse.json(documents.map((item) => ({
    _id: item._id.toString(),
    name: String(item.name),
    options: Array.isArray(item.options) ? item.options.map(String) : [],
  })) as CategoryGroup[]);
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });

  const body = await request.json().catch(() => null) as { name?: unknown; options?: unknown } | null;
  if (!body || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "Podaj nazwę grupy." }, { status: 400 });
  }
  if (!Array.isArray(body.options) || body.options.length === 0) {
    return NextResponse.json({ error: "Dodaj co najmniej jedną opcję." }, { status: 400 });
  }

  const name = body.name.trim();
  const options = [...new Set(body.options
    .filter((option): option is string => typeof option === "string")
    .map((option) => option.trim())
    .filter(Boolean))];
  if (!options.length) return NextResponse.json({ error: "Dodaj co najmniej jedną opcję." }, { status: 400 });

  const existing = await db.collection("category_groups").findOne({ name });
  if (existing) return NextResponse.json({ error: "Grupa o tej nazwie już istnieje." }, { status: 409 });

  const category = { name, options, createdAt: new Date() };
  const result = await db.collection("category_groups").insertOne(category);
  return NextResponse.json({
    name,
    options,
    createdAt: category.createdAt.toISOString(),
    _id: result.insertedId.toString(),
  }, { status: 201 });
}
