"use client";

import dynamic from "next/dynamic";
import type { GeoPoint } from "@/types/listing";

const LocationPicker = dynamic(
  () => import("./LocationPicker").then((module) => module.LocationPicker),
  {
    ssr: false,
    loading: () => <div className="location-picker-loading">Ładowanie mapy...</div>,
  },
);

export function LocationPickerLoader({
  value,
  onChange,
}: {
  value: GeoPoint | null;
  onChange: (location: GeoPoint) => void;
}) {
  return <LocationPicker value={value} onChange={onChange} />;
}
