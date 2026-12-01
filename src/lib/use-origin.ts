"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};
const PRODUCTION_SHORT_ORIGIN =
  process.env.NEXT_PUBLIC_SHORT_ORIGIN || "https://lnkp.vercel.app";

export function useOrigin(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ""
  );
}

export function useShortOrigin(): string {
  const origin = useOrigin();
  if (!origin) return PRODUCTION_SHORT_ORIGIN;
  if (origin.includes("localhost") || origin.includes("127.0.0.1")) {
    return origin;
  }
  return PRODUCTION_SHORT_ORIGIN;
}
