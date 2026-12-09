"use client";

import React from "react";
import { CalendarClock, CheckCircle2, Clock } from "lucide-react";
import { getDeadlineStatus } from "@/lib/documents";

interface DeadlineStatusBadgeProps {
  deadline?: string | null;
  detailed?: boolean;
}

export function DeadlineStatusBadge({ deadline, detailed = false }: DeadlineStatusBadgeProps) {
  const info = getDeadlineStatus(deadline);
  const Icon =
    info.urgency === "approaching"
      ? Clock
      : info.urgency === "rolling"
      ? CheckCircle2
      : CalendarClock;

  return (
    <span
      data-testid={`deadline-badge-${info.urgency}`}
      title={info.label}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${info.badgeClass}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{detailed ? info.label : info.shortLabel}</span>
    </span>
  );
}
