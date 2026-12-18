"use client";

import dynamic from "next/dynamic";
import type { IListing } from "@/types/listing";

const MapView = dynamic(() => import("./MapView").then((module) => module.MapView), {
  ssr: false,
  loading: () => <div className="map-loading">Ładowanie mapy...</div>,
});

export function MapViewLoader({ listings, activeId }: { listings: IListing[]; activeId: string | null }) {
  return <MapView listings={listings} activeId={activeId} />;
}
