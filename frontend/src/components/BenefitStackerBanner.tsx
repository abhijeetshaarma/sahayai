"use client";

import React, { useMemo, useState } from "react";
import { BenefitStackSummary } from "@/lib/api";
import {
  AlertTriangle,
  Calculator,
  Coins,
  HeartHandshake,
  Home,
  ShieldAlert,
  TrendingDown,
} from "lucide-react";

interface BenefitStackerBannerProps {
  stack: BenefitStackSummary | null | undefined;
  compact?: boolean;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function BenefitStackerBanner({ stack, compact = false }: BenefitStackerBannerProps) {
  const loanBreakdowns = useMemo(
    () =>
      (stack?.schemeBreakdowns || []).filter(
        (b) => !b.excludedFromStack && ((b.interestSubsidyPct || 0) > 0 || (b.maxLoanInr || 0) > 0)
      ),
    [stack]
  );

  const defaultMaxLoan = useMemo(() => {
    if (loanBreakdowns.length === 0) return 400000;
    const cap = Math.max(...loanBreakdowns.map((b) => b.maxLoanInr || 400000));
    return Math.min(cap, 800000);
  }, [loanBreakdowns]);

  const [loanAmount, setLoanAmount] = useState<number>(400000);
  const [tenorYears, setTenorYears] = useState<number>(5);

  if (!stack || stack.eligibleCount === 0) {
    return null;
  }

  const hasCash = stack.estimatedAnnualDirectCashInr > 0;
  const hasGrants = stack.estimatedOneTimeGrantsInr > 0;
  const hasHealth = stack.estimatedHealthCoverInr > 0;
  const hasLoans = loanBreakdowns.length > 0 || (stack.estimatedInterestSavingsInr || 0) > 0;

  const hasDeduction = stack.rawAnnualDirectCashBeforeDeductionInr > stack.estimatedAnnualDirectCashInr;
  const savedDoubleCount = stack.rawAnnualDirectCashBeforeDeductionInr - stack.estimatedAnnualDirectCashInr;

  // Compute interactive reducing-balance interest subsidy estimate
  const effectiveLoan = Math.min(
    loanAmount || defaultMaxLoan,
    Math.max(50000, ...loanBreakdowns.map((b) => b.maxLoanInr || 1000000))
  );
  const interactiveSubsidySavings = loanBreakdowns.reduce((acc, b) => {
    const pct = b.interestSubsidyPct || 0;
    if (pct <= 0) return acc;
    const principal = b.maxLoanInr ? Math.min(effectiveLoan, b.maxLoanInr) : effectiveLoan;
    // Average reducing balance factor ~ 0.55 * principal * rate * years
    return acc + Math.round(principal * (pct / 100) * tenorYears * 0.55);
  }, 0);

  return (
    <div
      data-testid="benefit-stacker-banner"
      className={`rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-amber-50/50 ${
        compact ? "p-3.5" : "p-4"
      } shadow-xs space-y-3`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-900">
          <Coins className="h-4 w-4 text-emerald-700" />
          <span>
            Benefit Breakdown & Conflict Optimizer ({stack.eligibleCount} Confirmed Scheme
            {stack.eligibleCount === 1 ? "" : "s"})
          </span>
        </div>
        {hasDeduction && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-950">
            <TrendingDown className="h-3.5 w-3.5" />
            {formatInr(savedDoubleCount)} overlap excluded
          </span>
        )}
      </div>

      {/* Distinct Separated Buckets (Never conflates cash, grants, family health cap, or loan credit) */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {hasCash && (
          <div className="rounded-xl border border-emerald-200 bg-white p-3">
            <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
              Cash / Year
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-950">
              {formatInr(stack.estimatedAnnualDirectCashInr)}
              <span className="text-xs font-semibold text-slate-600"> / yr</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Estimated annual DBT, scholarship, or pension transfers
            </p>
          </div>
        )}

        {hasGrants && (
          <div className="rounded-xl border border-amber-200 bg-white p-3">
            <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-amber-900">
              <Home className="h-3.5 w-3.5 text-amber-700" />
              One-Time Grants
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-950">
              {formatInr(stack.estimatedOneTimeGrantsInr)}
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Milestone housing, marriage, toolkit, or solar subsidies
            </p>
          </div>
        )}

        {hasHealth && (
          <div className="rounded-xl border border-teal-200 bg-white p-3">
            <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-teal-900">
              <HeartHandshake className="h-3.5 w-3.5 text-teal-700" />
              Health Coverage
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-950">
              {formatInr(stack.estimatedHealthCoverInr)}
              <span className="text-xs font-semibold text-slate-600"> / yr</span>
            </div>
            <p className="mt-0.5 text-xs font-semibold text-teal-800">
              Per family limit (cashless hospital cover, not cash in hand)
            </p>
          </div>
        )}

        {hasLoans && (
          <div className="rounded-xl border border-sky-200 bg-white p-3 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-sky-900">
              <Calculator className="h-3.5 w-3.5 text-sky-700" />
              Est. Interest Savings
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-950">
              {formatInr(interactiveSubsidySavings || stack.estimatedInterestSavingsInr || 0)}
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              On {formatInr(effectiveLoan)} loan over {tenorYears} yrs (repayable credit)
            </p>
          </div>
        )}
      </div>

      {/* Interactive Loan Interest-Subsidy Slider */}
      {loanBreakdowns.length > 0 && (
        <div
          data-testid="loan-subsidy-calculator"
          className="rounded-xl border border-sky-200 bg-sky-50/60 p-3 text-xs space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-sky-950">
            <span className="inline-flex items-center gap-1.5">
              <Calculator className="h-3.5 w-3.5 text-sky-700" />
              Interactive Loan Interest-Subsidy Calculator ({loanBreakdowns.map((b) => b.slug).join(", ")})
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-sky-900 ring-1 ring-sky-200">
              Est. Savings: {formatInr(interactiveSubsidySavings)}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-700">
                <span>Loan Amount</span>
                <span className="font-bold text-slate-900">{formatInr(effectiveLoan)}</span>
              </div>
              <input
                type="range"
                min={50000}
                max={2000000}
                step={50000}
                value={effectiveLoan}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className="w-full accent-sky-700"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-700">
                <span>Repayment / Moratorium Tenor</span>
                <span className="font-bold text-slate-900">{tenorYears} years</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={tenorYears}
                onChange={(e) => setTenorYears(Number(e.target.value))}
                className="w-full accent-sky-700"
              />
            </label>
          </div>
        </div>
      )}

      {/* Explicit "Excluded because" Conflict Graph Section */}
      {stack.conflicts && stack.conflicts.length > 0 && (
        <div className="space-y-2 border-t border-emerald-200/70 pt-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
            Conflict Graph — &ldquo;Excluded Because&rdquo; (Prevents Double-Counting &amp; Overlap)
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {stack.conflicts.map((conflict) => {
              const excludedPeers = conflict.schemeSlugs.filter((s) => s !== conflict.keptSlug);
              return (
                <div
                  key={conflict.groupId}
                  className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 font-bold">
                    <span className="inline-flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                      {conflict.title}
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 text-[11px] font-bold text-emerald-900 ring-1 ring-emerald-200">
                      Kept: {conflict.keptSlug}
                    </span>
                  </div>
                  {excludedPeers.length > 0 && (
                    <div className="mt-1 font-semibold text-rose-800">
                      Excluded: {excludedPeers.join(", ")} (choosing {conflict.keptSlug} excludes overlap)
                    </div>
                  )}
                  <p className="mt-1 leading-relaxed text-amber-900">{conflict.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-xs text-slate-600">{stack.disclaimer}</p>
    </div>
  );
}
