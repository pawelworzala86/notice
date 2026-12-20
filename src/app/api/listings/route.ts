import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { seedListings } from "@/lib/seed-listings";
import { filterListings } from "@/lib/filters";
import type { IListing } from "@/types/listing";
import { getCurrentUser } from "@/lib/auth";
import { createListingSchema } from "@/types/listing";

/**
 * OpenAPI:
 * GET /api/listings?q=&category=&tags=&filter=&mine=
 * Responses: 200 IListing[]
 * POST /api/listings
 * Request body: application/json CreateListingRequest
 * Responses: 201 IListing; 400 InvalidRequest; 401 Unauthorized; 503 DatabaseUnavailable
 */

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mine = params.get("mine") === "1";
  const user = await getCurrentUser(request);
  const categories: Record<string, string[]> = {};
  for (const value of params.getAll("filter")) {
    const separator = value.indexOf("::");
    if (separator < 1) continue;
    const group = value.slice(0, separator);
    const option = value.slice(separator + 2);
    if (!group || !option) continue;
    categories[group] = [...(categories[group] ?? []), option];
  }
  const filters = {
    q: params.get("q") ?? undefined,
    category: params.get("category") ?? undefined,
    tags: params.get("tags")?.split(",").filter(Boolean),
    categories: Object.keys(categories).length ? categories : undefined,
  };

  const db = await getDatabase();
  let listings = seedListings;

  if (db) {
    const query = mine
      ? user?.role === "super_admin"
        ? {}
        : user
          ? { ownerId: user._id }
          : { ownerId: "__no_authenticated_user__" }
      : {};
    const documents = await db.collection("listings").find(query).sort({ createdAt: -1 }).limit(200).toArray();
    listings = documents.map((document) => ({
      _id: document._id.toString(),
      title: String(document.title),
      description: String(document.description),
      category: String(document.category),
      tags: Array.isArray(document.tags) ? document.tags.map(String) : [],
      categories: document.categories && typeof document.categories === "object"
        ? Object.fromEntries(Object.entries(document.categories).map(([name, options]) => [
            name,
            Array.isArray(options) ? options.map(String) : [],
          ]))
        : undefined,
      location: document.location as IListing["location"],
      createdAt: new Date(document.createdAt).toISOString(),
      ownerId: typeof document.ownerId === "string" ? document.ownerId : undefined,
      ownerEmail: typeof document.ownerEmail === "string" ? document.ownerEmail : undefined,
      ownerPhone: typeof document.ownerPhone === "string" ? document.ownerPhone : undefined,
    }));
  }

  await db?.collection("listings").createIndex({ location: "2dsphere" });
  return NextResponse.json(filterListings(listings, filters));
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) {
    return NextResponse.json({ error: "Zaloguj się, aby dodać ogłoszenie." }, { status: 401 });
  }

  const parsed = createListingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Nieprawidłowe dane ogłoszenia." }, { status: 400 });
  }
  const body = parsed.data;

  const [lng, lat] = body.location.coordinates;
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ error: "Nieprawidłowe współrzędne." }, { status: 400 });
  }

  const db = await getDatabase();
  if (!db) {
    return NextResponse.json({ error: "MONGODB_URI nie jest skonfigurowane." }, { status: 503 });
  }

  const listing: Omit<IListing, "_id"> = {
    title: body.title.trim(),
    description: body.description.trim(),
    category: body.category.trim(),
    tags: body.tags.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.trim()).filter(Boolean),
    ...(body.categories && typeof body.categories === "object"
      ? {
          categories: Object.entries(body.categories).reduce<Record<string, string[]>>((result, [name, options]) => {
            if (Array.isArray(options)) {
              const cleaned = options
                .filter((option): option is string => typeof option === "string")
                .map((option) => option.trim())
                .filter(Boolean);
              if (cleaned.length > 0) result[name] = cleaned;
            }
            return result;
          }, {}),
        }
      : {}),
    location: { type: "Point", coordinates: [lng, lat] },
    createdAt: new Date().toISOString(),
    ownerId: user._id,
    ownerEmail: user.email,
    ...(user.phoneVisible && user.phone ? { ownerPhone: user.phone } : {}),
  };

  const result = await db.collection("listings").insertOne(listing);
  await db.collection("listings").createIndex({ location: "2dsphere" });
  return NextResponse.json({ ...listing, _id: result.insertedId.toString() }, { status: 201 });
}
