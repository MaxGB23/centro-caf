"use client";

import type { VisibilityState } from "@tanstack/react-table";
import { useEffect, useState } from "react";

export function useColumnVisibilityPersistence(
  key: string,
  initialState: VisibilityState = {},
) {
  // Initialize with consistent state for server/client hydration match
  const [visibility, setVisibility] = useState<VisibilityState>(initialState);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        setVisibility(JSON.parse(stored));
      }
    } catch (error) {
      console.error(
        "Error loading column visibility from localStorage:",
        error,
      );
    } finally {
      setIsLoaded(true);
    }
  }, [key]);

  // Save to localStorage on change, only after initial load is complete
  useEffect(() => {
    if (typeof window === "undefined" || !isLoaded) return;

    try {
      localStorage.setItem(key, JSON.stringify(visibility));
    } catch (error) {
      console.error("Error saving column visibility to localStorage:", error);
    }
  }, [visibility, isLoaded, key]);

  return [visibility, setVisibility] as const;
}
