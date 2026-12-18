"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { IListing } from "@/types/listing";
import { ListingCard } from "./ListingCard";
import { MapViewLoader } from "@/components/map/MapViewLoader";

export function ListingsExplorer() {
  const searchParams = useSearchParams();
  const [listings, setListings] = useState<IListing[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetch(`/api/listings${searchParams.size ? `?${searchParams.toString()}` : ""}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Nie udało się pobrać ogłoszeń.");
        return response.json() as Promise<IListing[]>;
      })
      .then(setListings)
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setListings([]);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [searchParams]);

  return (
    <main className="split-view">
      <section className="results-panel" aria-live="polite">
        <div className="results-header">
          <span>{loading ? "Wyszukiwanie..." : `${listings.length} ogłoszeń`}</span>
        </div>
        <div className="listing-list">
          {listings.map((listing) => (
            <ListingCard
              key={listing._id}
              listing={listing}
              active={listing._id === activeId}
              onHover={setActiveId}
              onSelect={setActiveId}
            />
          ))}
          {!loading && listings.length === 0 && (
            <div className="empty-state">
              <h2>Brak wyników</h2>
              <p>Spróbuj zmienić frazę lub kategorię.</p>
            </div>
          )}
        </div>
      </section>
      <section className="map-panel">
        <MapViewLoader listings={listings} activeId={activeId} />
      </section>
    </main>
  );
}
