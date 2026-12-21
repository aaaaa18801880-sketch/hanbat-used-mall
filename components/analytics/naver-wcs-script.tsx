"use client";

import Script from "next/script";
import { NAVER_WCS_ACCOUNT_ID } from "../../lib/site";

declare global {
  interface Window {
    wcs_add?: Record<string, string>;
    _nasa?: Record<string, unknown>;
    wcs?: {
      inflow: (domain?: string) => void;
      trans: (conv: { type: string; value?: string; id?: string }) => void;
    };
    wcs_do?: (nasa?: Record<string, unknown>) => void;
  }
}

function initNaverWcs() {
  if (typeof window === "undefined") return;
  window.wcs_add = window.wcs_add || {};
  window.wcs_add.wa = NAVER_WCS_ACCOUNT_ID;
  window._nasa = window._nasa || {};
  if (window.wcs) {
    window.wcs.inflow("hanbatmall.com");
    if (typeof window.wcs_do === "function") {
      window.wcs_do();
    }
  }
}

export function NaverWcsScript() {
  return (
    <Script
      id="naver-wcslog"
      src="https://wcs.naver.net/wcslog.js"
      strategy="afterInteractive"
      data-wcs-wa={NAVER_WCS_ACCOUNT_ID}
      onLoad={initNaverWcs}
    />
  );
}
