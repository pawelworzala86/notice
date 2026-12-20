import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import type { CategoryGroup } from "@/types/listing";
import { categoryGroupSchema } from "@/types/category";

/**
 * OpenAPI:
 * GET /api/categories
 * Responses: 200 CategoryGroup[]
 * POST /api/categories
 * Request body: application/json { name: string, options: string[], icon?: string }
 * Responses: 201 CategoryGroup; 401 Unauthorized; 403 Forbidden; 409 Conflict; 503 DatabaseUnavailable
 */

export async function GET() {
  const db = await getDatabase();
  if (!db) return NextResponse.json([]);

  const documents = await db.collection("category_groups").find().sort({ createdAt: 1 }).limit(100).toArray();
  return NextResponse.json(documents.map((item) => ({
    _id: item._id.toString(),
    name: String(item.name),
    options: Array.isArray(item.options) ? item.options.map(String) : [],
    icon: typeof item.icon === "string" ? item.icon : "",
  })) as CategoryGroup[]);
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });

  const body = await request.json().catch(() => null);
  const parsed = categoryGroupSchema.pick({ name: true, options: true, icon: true }).safeParse(body);
  if (!parsed.success) {
    if (!parsed.error.issues.some((issue) => issue.path[0] === "options")) {
      return NextResponse.json({ error: "Podaj nazwę grupy." }, { status: 400 });
    }
    return NextResponse.json({ error: "Podaj nazwę grupy." }, { status: 400 });
  }
  const name = parsed.data.name;
  const options = [...new Set(parsed.data.options)];
  const icon = parsed.data.icon ?? "";
  if (!options.length) return NextResponse.json({ error: "Dodaj co najmniej jedną opcję." }, { status: 400 });

  const existing = await db.collection("category_groups").findOne({ name });
  if (existing) return NextResponse.json({ error: "Grupa o tej nazwie już istnieje." }, { status: 409 });

  const category = { name, options, icon, createdAt: new Date() };
  const result = await db.collection("category_groups").insertOne(category);
  return NextResponse.json({
    name,
    options,
    icon,
    createdAt: category.createdAt.toISOString(),
    _id: result.insertedId.toString(),
  }, { status: 201 });
}
