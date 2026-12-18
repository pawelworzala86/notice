"use client";

import type { IListing } from "@/types/listing";

interface ListingCardProps {
  listing: IListing;
  active: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

export function ListingCard({ listing, active, onHover, onSelect }: ListingCardProps) {
  return (
    <article
      className={`listing-card${active ? " active" : ""}`}
      onMouseEnter={() => onHover(listing._id ?? null)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onSelect(listing._id ?? "")}
    >
      <div className="card-heading">
        <span className="category-badge">{listing.category}</span>
        <span className="date">{new Date(listing.createdAt).toLocaleDateString("pl-PL")}</span>
      </div>
      <h2>{listing.title}</h2>
      <p>{listing.description}</p>
      <div className="tags">
        {listing.tags.map((tag) => <span key={tag}>{tag}</span>)}
      </div>
    </article>
  );
}
