import path from "node:path";
import type { NextConfig } from "next";

const projectRoot = path.resolve(process.cwd());
const isDev = process.env.NODE_ENV !== "production";

function resolveSupabaseHost(): {
  origin: string;
  wsOrigin: string;
  hostname: string;
} {
  const raw = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" && parsed.hostname) {
      return {
        origin: parsed.origin,
        wsOrigin: `wss://${parsed.hostname}`,
        hostname: parsed.hostname,
      };
    }
  } catch {
    // 정적 빌드/환경변수 미주입 시 안전 폴백
  }
  return {
    origin: "https://*.supabase.co",
    wsOrigin: "wss://*.supabase.co",
    hostname: "**.supabase.co",
  };
}

const supabaseHost = resolveSupabaseHost();

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://www.google-analytics.com https://wcs.naver.net https://ssl.pstatic.net https://karrot-pixel.business.daangn.com`,
  "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "font-src 'self' data: https://cdn.jsdelivr.net",
  `img-src 'self' data: blob: ${supabaseHost.origin} https://hanbatmall.com https://www.google-analytics.com https://www.googletagmanager.com https://wcs.naver.net https://wcs.naver.com`,
  `connect-src 'self' ${supabaseHost.origin} ${supabaseHost.wsOrigin} https://www.google-analytics.com https://analytics.google.com https://*.google-analytics.com https://www.googletagmanager.com https://wcs.naver.net https://wcs.naver.com https://cdn.jsdelivr.net https://nam.veta.naver.com https://tivan.naver.com https://collect.daangn.com https://karrot-dsp-conversion-event.daangn.com`,
  "frame-src 'self' https://maps.google.com https://www.google.com",
  isDev
    ? "frame-ancestors *; base-uri 'self'; object-src 'none'; form-action 'self'"
    : "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(self), geolocation=(), microphone=(), payment=()",
  },
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy,
  },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "**.run.app",
    "*.asia-east1.run.app",
    "localhost",
    "127.0.0.1",
  ],
  experimental: {
    agentUpgrade: "security",
  },
  outputFileTracingRoot: projectRoot,
  turbopack: {
    root: projectRoot,
  },
  poweredByHeader: false,
  images: {
    // Vercel Hobby Image Optimization(/_next/image) 한도 소진을 막기 위해 비활성화 유지
    unoptimized: true,
    // Next.js 16 개발 경고 방지용 허용 quality 목록 (unoptimized 환경에서는 실제 변환 미수행)
    qualities: [70, 75, 80, 85, 90, 95, 100],
  },
  async redirects() {
    return [
      {
        source: "/aircon",
        destination:
          "/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0",
        permanent: true,
      },
      {
        source: "/guide/aircon-refrigerant-r32-r410a-r454b-guide",
        destination: "/guide/aircon-refrigerant-r22-r410a-r32-guide",
        permanent: true,
      },
      {
        source: "/guide/aircon-refrigerant-recovery-and-leak-check",
        destination: "/guide/aircon-removal-pump-down-piping",
        permanent: true,
      },
      {
        source: "/guide/aircon-refrigerant-recharge-cost-and-leak-first",
        destination: "/guide/aircon-refrigerant-annual-recharge-myth",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: isDev
              ? "no-store, must-revalidate"
              : "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
