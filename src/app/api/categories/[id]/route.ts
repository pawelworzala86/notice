import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDatabase } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import { z } from "zod";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });

  const parsed = z.object({
    name: z.string().trim().min(1),
    icon: z.string().trim().optional().default(""),
    parentId: z.string().trim().optional().default(""),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Podaj nazwę kategorii." }, { status: 400 });

  const objectId = new ObjectId(id);
  const existing = await db.collection("categories").findOne({ _id: objectId });
  if (!existing) return NextResponse.json({ error: "Nie znaleziono kategorii." }, { status: 404 });
  const previousName = typeof existing.name === "string" ? existing.name : "";
  const name = parsed.data.name;
  const icon = parsed.data.icon ?? "";
  const parentId = parsed.data.parentId ?? "";
  if (parentId === id) return NextResponse.json({ error: "Kategoria nie może być własną taksonomią nadrzędną." }, { status: 400 });

  if (await db.collection("categories").findOne({ _id: { $ne: objectId }, name })) {
    return NextResponse.json({ error: "Kategoria o tej nazwie już istnieje." }, { status: 409 });
  }
  if (parentId) {
    if (!ObjectId.isValid(parentId)) return NextResponse.json({ error: "Nieprawidłowa taksonomia nadrzędna." }, { status: 400 });
    const parent = await db.collection("categories").findOne({ _id: new ObjectId(parentId) });
    if (!parent) return NextResponse.json({ error: "Nie znaleziono kategorii nadrzędnej." }, { status: 404 });
    let ancestorId: string | null = parentId;
    const visited = new Set<string>();
    while (ancestorId) {
      if (ancestorId === id) {
        return NextResponse.json({ error: "Taksonomia tworzyłaby cykl nadrzędny." }, { status: 400 });
      }
      if (visited.has(ancestorId)) break;
      visited.add(ancestorId);
      if (!ObjectId.isValid(ancestorId)) break;
      const ancestor = await db.collection("categories").findOne({ _id: new ObjectId(ancestorId) }) as { parentId?: unknown } | null;
      ancestorId = typeof ancestor?.parentId === "string" ? ancestor.parentId : null;
    }
  }

  await db.collection("categories").updateOne(
    { _id: objectId },
    { $set: { name, icon, parentId: parentId || null } }
  );
  if (previousName && previousName !== name) {
    await db.collection("listings").updateMany({ category: previousName }, { $set: { category: name } });
  }
  return NextResponse.json({ _id: id, name, icon, parentId: parentId || undefined });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się." }, { status: 401 });
  if (user.role !== "super_admin") return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });

  const db = await getDatabase();
  if (!db) return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });
  const objectId = new ObjectId(id);
  const existing = await db.collection("categories").findOne({ _id: objectId });
  if (!existing) return NextResponse.json({ error: "Nie znaleziono kategorii." }, { status: 404 });
  const name = typeof existing.name === "string" ? existing.name : "";

  await db.collection("categories").deleteOne({ _id: objectId });
  await db.collection("categories").updateMany({ parentId: id }, { $set: { parentId: null } });
  if (name) await db.collection("listings").updateMany({ category: name }, { $set: { category: "Bez kategorii" } });
  return NextResponse.json({ success: true });
}
