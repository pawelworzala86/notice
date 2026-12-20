import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import type { TaxonomyCategory } from "@/types/listing";
import { z } from "zod";

/**
 * OpenAPI:
 * GET /api/categories
 * Responses: 200 TaxonomyCategory[]
 * POST /api/categories
 * Request body: application/json { name: string, icon?: string, parentId?: string }
 * Responses: 201 TaxonomyCategory; 401 Unauthorized; 403 Forbidden; 409 Conflict; 503 DatabaseUnavailable
 */

export async function GET() {
  const db = await getDatabase();
  if (!db) return NextResponse.json([]);

  const documents = await db.collection("categories").find().sort({ createdAt: 1 }).limit(100).toArray();
  const names = new Map(documents.map((item) => [item._id.toString(), String(item.name)]));
  return NextResponse.json(documents.map((item) => {
    const parentId = typeof item.parentId === "string" ? item.parentId : "";
    return {
      _id: item._id.toString(),
      name: String(item.name),
      icon: typeof item.icon === "string" ? item.icon : "",
      parentId: parentId || undefined,
      parentName: parentId ? names.get(parentId) : undefined,
    };
  }) as TaxonomyCategory[]);
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });

  const parsed = z.object({
    name: z.string().trim().min(1),
    icon: z.string().trim().optional().default(""),
    parentId: z.string().trim().optional().default(""),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Podaj nazwę kategorii." }, { status: 400 });
  const name = parsed.data.name;
  const icon = parsed.data.icon ?? "";
  const parentId = parsed.data.parentId ?? "";

  const existing = await db.collection("categories").findOne({ name });
  if (existing) return NextResponse.json({ error: "Grupa o tej nazwie już istnieje." }, { status: 409 });
  if (parentId) {
    if (!ObjectId.isValid(parentId)) return NextResponse.json({ error: "Nieprawidłowa taksonomia nadrzędna." }, { status: 400 });
    if (!await db.collection("categories").findOne({ _id: new ObjectId(parentId) })) {
      return NextResponse.json({ error: "Nie znaleziono kategorii nadrzędnej." }, { status: 404 });
    }
  }

  const category = { name, icon, parentId: parentId || null, createdAt: new Date() };
  const result = await db.collection("categories").insertOne(category);
  return NextResponse.json({
    _id: result.insertedId.toString(),
    name,
    icon,
    parentId: parentId || undefined,
  }, { status: 201 });
}
