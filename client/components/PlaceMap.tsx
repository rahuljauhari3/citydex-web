"use client";
import dynamic from "next/dynamic";
import { Loading } from "./ui";

/** Leaflet needs `window`, so the map only renders in the browser. */
const PlaceMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <Loading label="Loading map…" />,
});

export default PlaceMap;
export type { MapMarker } from "./LeafletMap";
