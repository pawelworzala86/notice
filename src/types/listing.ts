export type GeoPoint = {
  type: "Point";
  coordinates: [number, number];
};

export interface IListing {
  _id?: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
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
}
