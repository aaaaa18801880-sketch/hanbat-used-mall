// 파일 경로: app/event/[season]/page.tsx
// 현재 계절에 해당하는 단일 시즌 기획전(맞춤 추천·상담 전용 랜딩)만 노출하고, 비수기 접속은 현재 계절로 자동 이동한다.

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { STORE } from "../../../lib/site";
import {
  buildActiveSeasonRedirectPath,
  getCurrentSeasonSlug,
  getSeasonalEvent,
} from "../../../lib/seasonal-events";
import { serializeJsonLd } from "../../../lib/json-ld";
import { SeasonalEventClient } from "../../../components/event/seasonal-event-client";

export const dynamic = "force-dynamic";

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
  searchParams,
}: {
  params: Promise<{ season: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { season } = await params;
  const config = getSeasonalEvent(season);
  if (!config) {
    notFound();
  }

  const currentSeasonSlug = getCurrentSeasonSlug();
  if (config.slug !== currentSeasonSlug) {
    const resolvedSearchParams = await searchParams;
    redirect(
      buildActiveSeasonRedirectPath(currentSeasonSlug, resolvedSearchParams)
    );
  }

  const pageJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: config.seoTitle,
    description: config.seoDescription,
    url: `${STORE.url}/event/${config.slug}`,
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
      <SeasonalEventClient config={config} />
    </>
  );
}
