import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { seedListings } from "@/lib/seed-listings";
import { filterListings } from "@/lib/filters";
import type { IListing } from "@/types/listing";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mine = params.get("mine") === "1";
  const user = await getCurrentUser(request);
  const filters = {
    q: params.get("q") ?? undefined,
    category: params.get("category") ?? undefined,
    tags: params.get("tags")?.split(",").filter(Boolean),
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

  const body = await request.json().catch(() => null) as Partial<IListing> | null;
  if (
    !body ||
    typeof body.title !== "string" ||
    !body.title.trim() ||
    typeof body.description !== "string" ||
    typeof body.category !== "string" ||
    !body.category.trim() ||
    !Array.isArray(body.tags) ||
    body.location?.type !== "Point" ||
    !Array.isArray(body.location.coordinates) ||
    body.location.coordinates.length !== 2
  ) {
    return NextResponse.json({ error: "Nieprawidłowe dane ogłoszenia." }, { status: 400 });
  }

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
