// 파일 경로: app/event/[season]/page.tsx
// 현재 계절에 해당하는 단일 시즌 기획전(맞춤 추천·상담 전용 랜딩)만 노출하고, 비수기 접속은 현재 계절로 자동 이동한다.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STORE } from "../../../lib/site";
import {
  getCurrentSeasonSlug,
  getSeasonalEvent,
  SEASON_SLUGS,
} from "../../../lib/seasonal-events";
import { serializeJsonLd } from "../../../lib/json-ld";
import { SeasonalEventClient } from "../../../components/event/seasonal-event-client";

export const revalidate = 86400;

export function generateStaticParams() {
  return SEASON_SLUGS.map((season) => ({ season }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ season: string }>;
}): Promise<Metadata> {
  const { season } = await params;
  const requested = getSeasonalEvent(season);
  if (!requested) {
    return {
      title: `시즌 기획전 | ${STORE.name}`,
    };
  }

  const activeConfig = getSeasonalEvent(getCurrentSeasonSlug()) ?? requested;
  const canonical = `${STORE.url}/event/${activeConfig.slug}`;

  return {
    title: activeConfig.seoTitle,
    description: activeConfig.seoDescription,
    alternates: {
      canonical,
    },
    openGraph: {
      title: activeConfig.seoTitle,
      description: activeConfig.seoDescription,
      url: canonical,
      siteName: STORE.name,
      type: "website",
      images: [
        {
          url: `${STORE.url}${activeConfig.heroImageSrc}`,
          alt: activeConfig.heroImageAlt,
        },
      ],
    },
  };
}

export default async function SeasonalEventPage({
  params,
}: {
  params: Promise<{ season: string }>;
}) {
  const { season } = await params;
  const config = getSeasonalEvent(season);
  if (!config) {
    notFound();
  }

  const currentSeasonSlug = getCurrentSeasonSlug();
  const activeConfig =
    config.slug === currentSeasonSlug
      ? config
      : (getSeasonalEvent(currentSeasonSlug) ?? config);

  const pageJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: activeConfig.seoTitle,
    description: activeConfig.seoDescription,
    url: `${STORE.url}/event/${activeConfig.slug}`,
    areaServed: "대전광역시, 세종특별자치시, 충청권",
    provider: {
      "@type": "LocalBusiness",
      name: STORE.name,
      telephone: STORE.tel,
      address: {
        "@type": "PostalAddress",
        streetAddress: STORE.roadAddress,
        addressLocality: "대전광역시",
        addressCountry: "KR",
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(pageJsonLd) }}
      />
      <SeasonalEventClient
        config={activeConfig}
        requestedSlug={config.slug}
      />
    </>
  );
}
