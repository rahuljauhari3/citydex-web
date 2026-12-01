"use client";
import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";

export type MapMarker = { id: string; lat: number; lng: number; label: string; detail?: string; href?: string; color: string };

/** OpenStreetMap tiles with circle markers (no image assets to bundle). */
export default function LeafletMap({ center, zoom, markers, className = "h-80" }: { center: [number, number]; zoom: number; markers: MapMarker[]; className?: string }) {
  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className={`w-full border-4 border-wood-dark ${className}`}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {markers.map((m) => (
        <CircleMarker key={m.id} center={[m.lat, m.lng]} radius={9} pathOptions={{ color: "#2b1d14", weight: 2, fillColor: m.color, fillOpacity: 0.9 }}>
          <Popup>
            <strong>{m.label}</strong>
            {m.detail && <div>{m.detail}</div>}
            {m.href && (
              <div>
                <Link href={m.href}>View details →</Link>
              </div>
            )}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
