"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { CategoryGroup, IListing } from "@/types/listing";
import { ListingCard } from "./ListingCard";
import { MapViewLoader } from "@/components/map/MapViewLoader";

export function ListingsExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [listings, setListings] = useState<IListing[]>([]);
  const [categoryGroups, setCategoryGroups] = useState<CategoryGroup[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const selectedListing = listings.find((listing) => listing._id === selectedId) ?? null;

  function openListing(id: string) {
    setActiveId(id);
    setSelectedId(id);
  }

  function toggleFilter(group: string, option: string) {
    const key = `${group}::${option}`;
    const next = new URLSearchParams(searchParams.toString());
    const values = next.getAll("filter");
    if (values.includes(key)) {
      const remaining = values.filter((value) => value !== key);
      next.delete("filter");
      remaining.forEach((value) => next.append("filter", value));
    } else {
      next.append("filter", key);
    }
    router.push(next.size ? `/?${next.toString()}` : "/");
  }

  useEffect(() => {
    fetch("/api/categories")
      .then(async (response) => {
        if (!response.ok) return [];
        return response.json() as Promise<CategoryGroup[]>;
      })
      .then(setCategoryGroups)
      .catch(() => setCategoryGroups([]));
  }, []);

  useEffect(() => {
    function toggleFilters() {
      setFiltersOpen((open) => !open);
    }
    window.addEventListener("toggle-filter-drawer", toggleFilters);
    return () => window.removeEventListener("toggle-filter-drawer", toggleFilters);
  }, []);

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
      {filtersOpen && (
        <button
          className="filters-backdrop"
          type="button"
          aria-label="Zamknij filtry"
          onClick={() => setFiltersOpen(false)}
        />
      )}
      <aside className={`filters-drawer${filtersOpen ? " open" : ""}`} aria-label="Filtry">
            <div className="filters-drawer-header">
              <h2>Filtry</h2>
              <div className="filters-drawer-actions">
                <button
                  className="apply-filters-button"
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                >
                  Filtruj
                </button>
                <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Zamknij filtry">×</button>
              </div>
            </div>
            {categoryGroups.map((group) => (
              <fieldset className="filter-group" key={group._id ?? group.name}>
                <legend>{group.name}</legend>
                {group.options.map((option) => {
                  const key = `${group.name}::${option}`;
                  return (
                    <label className="filter-option" key={option}>
                      <input
                        type="checkbox"
                        checked={searchParams.getAll("filter").includes(key)}
                        onChange={() => toggleFilter(group.name, option)}
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </fieldset>
            ))}
            {categoryGroups.length === 0 && <p className="muted">Brak zdefiniowanych kategorii.</p>}
      </aside>
      <section className="results-panel" aria-live="polite">
        {selectedListing ? (
          <article className="listing-detail">
            <button className="detail-back" type="button" onClick={() => setSelectedId(null)}>
              ← Cofnij
            </button>
            <div className="detail-meta">
              <span className="category-badge">{selectedListing.category}</span>
              <span className="date">
                {new Date(selectedListing.createdAt).toLocaleDateString("pl-PL")}
              </span>
            </div>
            <h1>{selectedListing.title}</h1>
            <p className="detail-description">{selectedListing.description}</p>
            <div className="tags">
              {selectedListing.tags.map((tag) => <span key={tag}>{tag}</span>)}
            </div>
            {(selectedListing.ownerPhone || selectedListing.ownerEmail) && (
              <div className="detail-contact">
                <h2>Kontakt</h2>
                {selectedListing.ownerPhone && <a href={`tel:${selectedListing.ownerPhone}`}>{selectedListing.ownerPhone}</a>}
                {selectedListing.ownerEmail && <a href={`mailto:${selectedListing.ownerEmail}`}>{selectedListing.ownerEmail}</a>}
              </div>
            )}
          </article>
        ) : (
          <>
            <div className="results-header">
              <span>{loading ? "Wyszukiwanie..." : `${listings.length} ogłoszeń`}</span>
              <button
                className="mobile-filter-button"
                type="button"
                onClick={() => setFiltersOpen(true)}
              >
                Filtry
              </button>
            </div>
            <div className="listing-list">
              {listings.map((listing) => (
                <ListingCard
                  key={listing._id}
                  listing={listing}
                  active={listing._id === activeId}
                  onHover={setActiveId}
                  onSelect={openListing}
                />
              ))}
              {!loading && listings.length === 0 && (
                <div className="empty-state">
                  <h2>Brak wyników</h2>
                  <p>Spróbuj zmienić frazę lub kategorię.</p>
                </div>
              )}
            </div>
          </>
        )}
      </section>
      <section className="map-panel">
        <MapViewLoader listings={listings} activeId={activeId} onSelect={openListing} />
      </section>
    </main>
  );
}
