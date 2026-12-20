import { z } from "zod";

export const geoPointSchema = z.object({
  type: z.literal("Point"),
  coordinates: z.tuple([z.number(), z.number()])
    .refine(([lng, lat]) => lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90),
});

export const listingSchema = z.object({
  _id: z.string().optional(),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  category: z.string().trim().min(1),
  tags: z.array(z.string().trim().min(1)),
  categories: z.record(z.string(), z.array(z.string())).optional(),
  location: geoPointSchema,
  createdAt: z.string(),
  ownerId: z.string().optional(),
  ownerEmail: z.string().email().optional(),
  ownerPhone: z.string().optional(),
});

export const createListingSchema = listingSchema.omit({
  _id: true,
  createdAt: true,
  ownerId: true,
  ownerEmail: true,
  ownerPhone: true,
});

export const listingFiltersSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  categories: z.record(z.string(), z.array(z.string())).optional(),
});

export type GeoPoint = z.infer<typeof geoPointSchema>;

export interface IListing {
  _id?: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  categories?: Record<string, string[]>;
  location: GeoPoint;
  createdAt: string;
  ownerId?: string;
  ownerEmail?: string;
  ownerPhone?: string;
}

export interface ListingFilters {
  q?: string;
  category?: string;
  tags?: string[];
  categories?: Record<string, string[]>;
}

export interface CategoryGroup {
  _id?: string;
  name: string;
  options: string[];
  createdAt?: string;
}

export interface TaxonomyCategory {
  _id?: string;
  name: string;
  icon?: string;
  parentId?: string;
  parentName?: string;
  createdAt?: string;
}
