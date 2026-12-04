"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { OfficeItem, apiFetch } from "@/lib/api";
import { MapPin, Navigation, Phone, X } from "lucide-react";

interface NearestOfficeDrawerProps {
  category: string | null;
  schemeTitle?: string;
  onClose: () => void;
}

export function NearestOfficeDrawer({ category, schemeTitle, onClose }: NearestOfficeDrawerProps) {
  const [offices, setOffices] = useState<OfficeItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!category) return;
    setLoading(true);
    const params = new URLSearchParams({ category });
    apiFetch<OfficeItem[]>(`/api/offices?${params.toString()}`)
      .then((list) => setOffices(list.slice(0, 6)))
      .catch(() => setOffices([]))
      .finally(() => setLoading(false));
  }, [category]);

  if (!category) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Nearest Facilitation Offices</h2>
            <p className="text-xs text-slate-500">
              {schemeTitle ? `${schemeTitle} · ` : ""}Category: <span className="font-semibold uppercase">{category}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
          {loading ? (
            <p className="text-xs text-slate-500">Finding nearby CSC and government offices...</p>
          ) : offices.length === 0 ? (
            <p className="text-xs text-slate-500">No matching offices found for this category.</p>
          ) : (
            offices.map((o) => (
              <div key={o.id} className="rounded-xl border border-slate-200 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{o.name}</span>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {o.officeType}
                  </span>
                </div>
                <p className="mt-1 flex items-start gap-1 text-slate-600">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{o.address}</span>
                </p>
                {o.phone && (
                  <p className="mt-1 flex items-center gap-1 text-slate-600">
                    <Phone className="h-3 w-3 text-slate-400" />
                    <span>{o.phone}</span>
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">{o.hours}</span>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${o.latitude},${o.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                  >
                    <Navigation className="h-3 w-3" />
                    Directions
                  </a>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-slate-100 pt-3">
          <Link
            href={`/offices?category=${encodeURIComponent(category)}`}
            onClick={onClose}
            className="block w-full rounded-xl bg-emerald-600 py-2 text-center text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Open Full Interactive Office Map
          </Link>
        </div>
      </div>
    </div>
  );
}
