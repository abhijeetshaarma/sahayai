"use client";

import React, { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { OfficeItem, apiFetch } from "@/lib/api";
import { INDIA_STATES_AND_UTS } from "@/lib/states";
import { Clock, LocateFixed, MapPin, Navigation, Phone } from "lucide-react";

const OfficeMap = dynamic(() => import("@/components/OfficeMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-80 w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-xs text-slate-500">
      Loading interactive map...
    </div>
  ),
});

function OfficesExplorerInner() {
  const searchParams = useSearchParams();
  const [offices, setOffices] = useState<OfficeItem[]>([]);
  const [stateFilter, setStateFilter] = useState("");
  const [district, setDistrict] = useState("");
  const [officeType, setOfficeType] = useState("");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [locError, setLocError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (stateFilter) params.set("state", stateFilter);
        if (district) params.set("district", district);
        if (officeType) params.set("office_type", officeType);
        if (category) params.set("category", category);
        if (userLocation) {
          params.set("lat", String(userLocation.lat));
          params.set("lng", String(userLocation.lng));
        }
        const data = await apiFetch<OfficeItem[]>(`/api/offices?${params.toString()}`);
        setOffices(data);
        localStorage.setItem("sahayai_offline_offices", JSON.stringify(data));
      } catch {
        const cached = localStorage.getItem("sahayai_offline_offices");
        if (cached) {
          setOffices(JSON.parse(cached));
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [stateFilter, district, officeType, category, userLocation]);

  const detectLocation = () => {
    setLocError(null);
    if (!navigator.geolocation) {
      setLocError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        // Fallback to Bhubaneswar center for quick demo if permission denied
        setLocError("Location permission denied; showing distances from Bhubaneswar (20.2961, 85.8245).");
        setUserLocation({ lat: 20.2961, lng: 85.8245 });
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Nearest CSC & Government Office Finder</h1>
          <p className="text-sm text-slate-600">
            Locate Common Service Centres (Mo Seba Kendra), Block Offices, Collectorates, and Agriculture Offices.
          </p>
        </div>

        <button
          type="button"
          onClick={detectLocation}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <LocateFixed className="h-4 w-4" />
          Use My Location
        </button>
      </div>

      {locError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          {locError}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
        >
          <option value="">All States & UTs</option>
          {INDIA_STATES_AND_UTS.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
        >
          <option value="">All Districts</option>
          {["Khordha", "Cuttack", "Puri", "Ganjam", "Sambalpur", "Sundargarh", "Mayurbhanj", "Balasore", "Koraput", "Kalahandi"].map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <select
          value={officeType}
          onChange={(e) => setOfficeType(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
        >
          <option value="">All Office Types</option>
          <option value="CSC">CSC / Mo Seba Kendra</option>
          <option value="BLOCK_OFFICE">Block Office</option>
          <option value="DISTRICT_COLLECTORATE">District Collectorate</option>
          <option value="AGRICULTURE_OFFICE">Agriculture Office</option>
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
        >
          <option value="">All Scheme Categories</option>
          <option value="farmer">Farmer</option>
          <option value="student">Student</option>
          <option value="women">Women</option>
          <option value="senior_citizen">Senior Citizen</option>
          <option value="health">Health</option>
          <option value="housing">Housing</option>
          <option value="business">Small Business</option>
        </select>
      </div>

      <OfficeMap offices={offices} userLocation={userLocation} />

      {loading ? (
        <div className="py-8 text-center text-sm text-slate-500">Loading offices...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {offices.map((o) => (
            <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">{o.name}</h2>
                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  {o.officeType}
                </span>
              </div>
              <div className="mt-1 text-xs font-medium text-slate-500">
                {o.district}, {o.state}
                {o.distanceKm != null && (
                  <span className="ml-2 rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                    {o.distanceKm} km away
                  </span>
                )}
              </div>
              <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{o.address}</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                {o.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {o.phone}
                  </span>
                )}
                {o.hours && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {o.hours}
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                <div className="flex flex-wrap gap-1">
                  {o.schemeCategories.map((c) => (
                    <span key={c} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                      {c}
                    </span>
                  ))}
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${o.latitude},${o.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Directions
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OfficesPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-slate-500">Loading office finder...</div>}>
      <OfficesExplorerInner />
    </Suspense>
  );
}
