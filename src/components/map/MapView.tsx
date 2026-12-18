"use client";

import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import type { IListing } from "@/types/listing";

const defaultIcon = L.divIcon({
  className: "custom-marker",
  html: "<span></span>",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const activeIcon = L.divIcon({
  className: "custom-marker active-marker",
  html: "<span></span>",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function createClusterIcon(cluster: { getChildCount(): number }) {
  const count = cluster.getChildCount();
  const size = count < 10 ? 44 : count < 100 ? 52 : 60;

  return L.divIcon({
    className: "listing-cluster",
    html: `<span>${count}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function SelectMarker({
  listing,
  active,
  onSelect,
}: {
  listing: IListing;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (active) {
      map.flyTo([listing.location.coordinates[1], listing.location.coordinates[0]], 10, { duration: 0.6 });
    }
  }, [active, listing, map]);

  return (
    <Marker
      position={[listing.location.coordinates[1], listing.location.coordinates[0]]}
      icon={active ? activeIcon : defaultIcon}
      eventHandlers={{ click: () => onSelect(listing._id ?? "") }}
    >
      <Popup>
        <strong>{listing.title}</strong>
        <br />
        {listing.category}
      </Popup>
    </Marker>
  );
}

export function MapView({
  listings,
  activeId,
  onSelect,
}: {
  listings: IListing[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <MapContainer center={[52.1, 19.4]} zoom={6} scrollWheelZoom className="leaflet-map">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MarkerClusterGroup chunkedLoading iconCreateFunction={createClusterIcon}>
        {listings.map((listing) => (
          <SelectMarker
            key={listing._id}
            listing={listing}
            active={listing._id === activeId}
            onSelect={onSelect}
          />
        ))}
      </MarkerClusterGroup>
    </MapContainer>
  );
}
