"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { KARROT_PIXEL_ID } from "../../lib/site";
import { captureAttributionFromLocation } from "../../lib/attribution";

declare global {
  interface Window {
    karrotPixel?: {
      init: (pixelId: string) => void;
      track: (
        eventName: string,
        params?: Record<string, string | number | boolean>
      ) => void;
    };
  }
}

export function KarrotPixelScript() {
  const pathname = usePathname();
  const initializedRef = useRef(false);
  const lastTrackedPathRef = useRef<string | null>(null);

  const trackViewPageOnceForPath = (path: string) => {
    if (
      !KARROT_PIXEL_ID ||
      typeof window === "undefined" ||
      typeof window.karrotPixel?.track !== "function"
    ) {
      return;
    }
    if (lastTrackedPathRef.current === path) return;
    try {
      window.karrotPixel.track("ViewPage");
      lastTrackedPathRef.current = path;
    } catch {
      // ignore pixel runtime errors
    }
  };

  const handleScriptLoad = () => {
    if (!KARROT_PIXEL_ID || typeof window === "undefined") return;
    if (!initializedRef.current && typeof window.karrotPixel?.init === "function") {
      try {
        window.karrotPixel.init(KARROT_PIXEL_ID);
        initializedRef.current = true;
      } catch {
        return;
      }
    }
    trackViewPageOnceForPath(pathname || "/");
  };

  useEffect(() => {
    captureAttributionFromLocation();
    if (initializedRef.current) {
      trackViewPageOnceForPath(pathname || "/");
    }
  }, [pathname]);

  if (!KARROT_PIXEL_ID) {
    return null;
  }

  return (
    <Script
      id="karrot-pixel"
      src="https://karrot-pixel.business.daangn.com/karrot-pixel.js"
      strategy="afterInteractive"
      onLoad={handleScriptLoad}
    />
  );
}
