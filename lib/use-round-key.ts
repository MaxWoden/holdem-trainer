"use client";

import { useRef } from "react";

export function useRoundKey() {
  const pending = useRef<{ payload: string; key: string } | null>(null);

  function keyFor(payload: unknown) {
    const fingerprint = JSON.stringify(payload);
    const current = pending.current;
    if (current && current.payload === fingerprint) return current.key;

    const key = crypto.randomUUID();
    pending.current = { payload: fingerprint, key };
    return key;
  }

  function finish(key: string) {
    if (pending.current?.key === key) pending.current = null;
  }

  return { keyFor, finish };
}
