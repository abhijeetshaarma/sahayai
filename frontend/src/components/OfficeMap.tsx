"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { OfficeItem } from "@/lib/api";

interface OfficeMapProps {
  offices: OfficeItem[];
  userLocation?: { lat: number; lng: number } | null;
}

export default function OfficeMap({ offices, userLocation }: OfficeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const center: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : offices.length > 0
      ? [offices[0].latitude, offices[0].longitude]
      : [20.2961, 85.8245];

    const map = L.map(containerRef.current).setView(center, offices.length <= 2 ? 11 : 7);
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    const officeIcon = L.divIcon({
      className: "sahayai-office-pin",
      html: `<div style="width:18px;height:18px;border-radius:9999px;background:#059669;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    if (userLocation) {
      const userIcon = L.divIcon({
        className: "sahayai-user-pin",
        html: `<div style="width:16px;height:16px;border-radius:9999px;background:#2563eb;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .addTo(map)
        .bindPopup("<strong>Your Location</strong>");
    }

    const bounds: [number, number][] = [];
    for (const o of offices) {
      const coords: [number, number] = [o.latitude, o.longitude];
      bounds.push(coords);
      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${o.latitude},${o.longitude}`;
      const distText = o.distanceKm != null ? `<br/>Distance: <b>${o.distanceKm} km</b>` : "";
      L.marker(coords, { icon: officeIcon })
        .addTo(map)
        .bindPopup(
          `<div style="font-size:12px;line-height:1.4;">
            <strong>${o.name}</strong><br/>
            <span>${o.officeType} · ${o.district}</span><br/>
            <span>${o.address}</span>${distText}<br/>
            <a href="${directionsUrl}" target="_blank" rel="noreferrer" style="color:#059669;font-weight:600;">Open Directions &rarr;</a>
          </div>`
        );
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [28, 28] });
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [offices, userLocation]);

  return (
    <div
      ref={containerRef}
      className="h-80 w-full rounded-2xl border border-slate-200 bg-slate-100 shadow-xs"
    />
  );
}
