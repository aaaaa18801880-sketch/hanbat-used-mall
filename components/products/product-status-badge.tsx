"use client";

import React, { useSyncExternalStore } from "react";
import {
  getKstDateKey,
  getProductStatusLabel,
  isProductReserved,
  isProductSold,
  isWithinKstDays,
} from "../../lib/site";

const emptySubscribe = () => () => {};

function getClientKstTodayKey(): string {
  return getKstDateKey(new Date());
}

function getServerKstTodayKey(): string {
  return "";
}

export function isNewArrivalProduct(
  createdAt?: string | null,
  referenceKstDateKey?: string,
  days = 7
): boolean {
  const refKey = referenceKstDateKey || getKstDateKey(new Date());
  return isWithinKstDays(createdAt, refKey, days);
}

export function ProductStatusBadge({
  status,
  createdAt,
  showNew = true,
  className = "",
}: {
  status?: string | null;
  createdAt?: string | null;
  showNew?: boolean;
  className?: string;
}) {
  const sold = isProductSold(status);
  const reserved = isProductReserved(status);
  const label = getProductStatusLabel(status);

  const todayKstKey = useSyncExternalStore(
    emptySubscribe,
    getClientKstTodayKey,
    getServerKstTodayKey
  );

  const isFresh =
    showNew &&
    !sold &&
    Boolean(todayKstKey) &&
    isNewArrivalProduct(createdAt, todayKstKey, 7);

  return (
    <div className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      <span
        className={`inline-flex items-center rounded px-2 py-0.5 text-hb-xs font-semibold ${
          sold
            ? "bg-hb-ink-soft text-white"
            : reserved
            ? "bg-hb-brand-text text-white"
            : "bg-hb-ink text-white"
        }`}
      >
        {label}
      </span>
      {isFresh && (
        <span className="inline-flex items-center rounded bg-hb-orange-subtle border border-hb-orange-border px-2 py-0.5 text-hb-xs font-semibold text-hb-brand-text">
          신규입고
        </span>
      )}
    </div>
  );
}
