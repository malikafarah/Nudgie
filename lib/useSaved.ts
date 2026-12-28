"use client";
import { useState } from "react";

// Like useState, but remembered on this device. Only use it on screens behind
// the login, which are never rendered on the server.
export function useSaved<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(`nudgie:${key}`);
      return saved === null ? initial : (JSON.parse(saved) as T);
    } catch {
      return initial;
    }
  });

  const set = (next: T) => {
    setValue(next);
    try {
      localStorage.setItem(`nudgie:${key}`, JSON.stringify(next));
    } catch {
      // Private browsing can refuse storage. The app still works without it.
    }
  };
  return [value, set] as const;
}
