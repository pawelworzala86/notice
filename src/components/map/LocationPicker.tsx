"use client";

import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoPoint } from "@/types/listing";

const markerIcon = L.divIcon({
  className: "location-picker-marker",
  html: "<span></span>",
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface LocationPickerProps {
  value: GeoPoint | null;
  onChange: (location: GeoPoint) => void;
}

function MapClickHandler({ onChange }: Pick<LocationPickerProps, "onChange">) {
  useMapEvents({
    click(event) {
      onChange({
        type: "Point",
        coordinates: [event.latlng.lng, event.latlng.lat],
      });
    },
  });
  return null;
}

export function LocationPicker({ value, onChange }: LocationPickerProps) {
  const center: [number, number] = value
    ? [value.coordinates[1], value.coordinates[0]]
    : [52.2297, 21.0122];

  return (
    <MapContainer center={center} zoom={6} scrollWheelZoom className="location-picker">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapClickHandler onChange={onChange} />
      {value && (
        <Marker
          position={[value.coordinates[1], value.coordinates[0]]}
          icon={markerIcon}
        />
      )}
    </MapContainer>
  );
}
