"use client";

import React from "react";
import { BenefitStackSummary } from "@/lib/api";
import { AlertTriangle, Coins, HeartHandshake, Home, ShieldAlert } from "lucide-react";

interface BenefitStackerBannerProps {
  stack: BenefitStackSummary | null | undefined;
  compact?: boolean;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function BenefitStackerBanner({ stack, compact = false }: BenefitStackerBannerProps) {
  if (!stack || stack.eligibleCount === 0) {
    return null;
  }

  const hasDeduction = stack.rawAnnualDirectCashBeforeDeductionInr > stack.estimatedAnnualDirectCashInr;
  const savedDoubleCount = stack.rawAnnualDirectCashBeforeDeductionInr - stack.estimatedAnnualDirectCashInr;

  return (
    <div
      data-testid="benefit-stacker-banner"
      className={`rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-amber-50/60 ${
        compact ? "p-3" : "p-4"
      } shadow-xs`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
            <Coins className="h-4 w-4 text-emerald-600" />
            Combined Benefit Stacker ({stack.eligibleCount} Eligible Scheme{stack.eligibleCount === 1 ? "" : "s"})
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {formatInr(stack.estimatedAnnualDirectCashInr)}
              <span className="text-sm font-semibold text-slate-600"> / year</span>
            </span>
            <span className="text-xs font-medium text-emerald-800">
              Net Non-Conflicting Annual Cash & Pensions
            </span>
            {hasDeduction && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                {formatInr(savedDoubleCount)} overlap excluded
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {stack.estimatedOneTimeGrantsInr > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-white px-2.5 py-1.5 font-semibold text-amber-900">
              <Home className="h-3.5 w-3.5 text-amber-600" />
              <span>+{formatInr(stack.estimatedOneTimeGrantsInr)} One-Time Grants</span>
            </div>
          )}
          {stack.estimatedHealthCoverInr > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-2.5 py-1.5 font-semibold text-teal-900">
              <HeartHandshake className="h-3.5 w-3.5 text-teal-600" />
              <span>+{formatInr(stack.estimatedHealthCoverInr)}/yr Health Cover</span>
            </div>
          )}
        </div>
      </div>

      {stack.conflicts && stack.conflicts.length > 0 && (
        <div className="mt-3 space-y-2 border-t border-emerald-200/70 pt-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
            Mutually Exclusive / Overlapping Schemes Detected (Double-Counting Prevented)
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {stack.conflicts.map((conflict) => (
              <div
                key={conflict.groupId}
                className="rounded-xl border border-amber-200 bg-amber-50/90 p-2.5 text-[11px] text-amber-950"
              >
                <div className="flex items-start justify-between gap-2 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    {conflict.title}
                  </span>
                  <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                    Kept: {conflict.keptSlug}
                  </span>
                </div>
                <p className="mt-1 text-amber-900/90">{conflict.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="mt-2 text-[11px] text-slate-600">{stack.disclaimer}</p>
    </div>
  );
}
