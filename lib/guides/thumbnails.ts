// 파일 경로: lib/guides/thumbnails.ts
// 정보 게시판 72편 전체에 게시글 주제별 고유 메인 이미지(16:9), 반응형 WebP,
// 네이버 모바일 1:1 스퀘어, 카카오톡·SNS 1200x630 에디토리얼 OG 경로를 1:1 매핑하는 SSOT 헬퍼

import type { InfoGuideCategory, InfoGuideHeroImage } from "./types";

export type GuideThumbnailKind = "photo" | "diagram";

export interface ResolvedGuideThumbnail {
  src: string;
  alt: string;
  kind: GuideThumbnailKind;
  thumb400Src: string;
  thumb760Src: string;
  squareSrc: string;
  ogSrc: string;
}

export const GUIDE_BOARD_OG_IMAGE_SRC = "/images/guide/og/guide-board.jpg";

export function buildGuideThumbnailVariantPaths(slug: string): {
  src: string;
  thumb400Src: string;
  thumb760Src: string;
  squareSrc: string;
  ogSrc: string;
} {
  return {
    src: `/images/guide/photos/${slug}.jpg`,
    thumb400Src: `/images/guide/thumbs/${slug}-400w.webp`,
    thumb760Src: `/images/guide/thumbs/${slug}-760w.webp`,
    squareSrc: `/images/guide/square/${slug}-800.jpg`,
    ogSrc: `/images/guide/og/${slug}.jpg`,
  };
}

interface RawSlugThumbnailEntry {
  alt: string;
  kind: GuideThumbnailKind;
}

const RAW_SLUG_THUMBNAIL_MAP: Record<string, RawSlugThumbnailEntry> = {
  "new-aircon-repair-delay": {
    kind: "photo",
    alt: "밝은 거실에 설치된 스탠드 에어컨의 상태와 부품을 현장에서 점검하는 기사 실사 사진",
  },
  "voltage-220v-vs-380v": {
    kind: "photo",
    alt: "상가 분전함 내부의 단상 220V·삼상 380V 차단기와 배선 실사 사진",
  },
  "startup-closure-docs-and-power": {
    kind: "photo",
    alt: "창업 준비 중인 식당·카페 주방의 업소용 4도어 냉장고·쇼케이스·조리 설비 실사 사진",
  },
  "electricity-bill-capacity-and-kepco": {
    kind: "photo",
    alt: "상가 건물 전력 계량기와 배관 설비가 정렬된 전기실 벽면 실사 사진",
  },
  "ladder-truck-and-clearance": {
    kind: "photo",
    alt: "아파트 발코니로 사다리차 리프트를 이용해 대형 냉장고를 안전하게 반입하는 현장 실사 사진",
  },
  "why-used-over-new-and-store-over-p2p": {
    kind: "photo",
    alt: "한밭중고전자 대전 중촌동 1·2층 직영 전시장과 전용 주차장 실물 외관 전경",
  },
  "appliance-buyback-no-deduction-guide": {
    kind: "photo",
    alt: "가정 주방에서 매입 견적 확인을 위해 양문형 냉장고 정면을 스마트폰으로 촬영하는 실사 사진",
  },
  "aircon-how-it-works-and-parts": {
    kind: "photo",
    alt: "에어컨 내부 동배관 열교환기와 알루미늄 방열핀, 배관 구조 근접 실사 사진",
  },
  "why-outdoor-unit-survives-rain-and-shock": {
    kind: "photo",
    alt: "에어컨 실외기 내부 팬·컴프레서·열교환기 방수 설계 구조 실사 사진",
  },
  "what-is-pcb-and-why-it-fails": {
    kind: "photo",
    alt: "인버터 에어컨 제어부 PCB 전자기판과 방열판·배선 커넥터 근접 실사 사진",
  },
  "why-ceiling-aircon-install-costs-more": {
    kind: "photo",
    alt: "상가 카페 천장에 매립·노출 배관과 함께 시공된 4웨이 천장형 에어컨 실사 사진",
  },
  "why-no-outdoor-unit-on-walkway-defrost": {
    kind: "photo",
    alt: "겨울철 눈 내린 상가 외벽 하단에 설치된 에어컨 실외기와 제상수 배수 구역 실사 사진",
  },
  "fixed-speed-vs-inverter-aircon": {
    kind: "photo",
    alt: "채광 좋은 아파트 거실에 설치된 최신 인버터 스탠드 에어컨과 생활가전 실내 실사 사진",
  },
  "fridge-warm-not-cooling-defrost": {
    kind: "photo",
    alt: "문을 연 스테인리스 냉장고 내부 냉기 온도를 적외선 온도계로 점검하는 현장 실사 사진",
  },
  "top-load-vs-front-load-washer-used-tips": {
    kind: "photo",
    alt: "다용도실에 설치된 드럼 세탁기의 내부 스테인리스 세탁조와 도어 패킹 점검 실사 사진",
  },
  "why-never-lay-fridge-flat-moving": {
    kind: "photo",
    alt: "대형 스테인리스 냉장고를 수직 상태로 두 기사가 안전하게 운반·배치하는 현장 실사 사진",
  },
  "commercial-45box-direct-vs-fan-cooling": {
    kind: "photo",
    alt: "식당 주방에 설치된 업소용 4도어 45박스 스테인리스 냉장고와 후드 설비 실사 사진",
  },
  "commercial-icemaker-not-freezing-causes": {
    kind: "photo",
    alt: "카페 바 하부에 설치된 스테인리스 업소용 제빙기와 급수·방열 간격 점검 실사 사진",
  },
  "commercial-dishwasher-3-essentials": {
    kind: "photo",
    alt: "업소용 스테인리스 주방 작업대와 급수·배수 주방 설비 현장 실사 사진",
  },
  "aircon-refrigerant-annual-recharge-myth": {
    kind: "diagram",
    alt: "에어컨 냉매 밀폐 순환 회로와 미세 누설 점검 기준 도해 이미지",
  },
  "aircon-pyeong-sizing-cafe-restaurant": {
    kind: "diagram",
    alt: "실평수 20평 기준 사무실·카페·음식점·고깃집별 권장 에어컨 평형 비교 도해 이미지",
  },
  "heat-pump-vs-heater-dryer-used-tips": {
    kind: "photo",
    alt: "자연광 실내에 배치된 화이트 드럼형 의류건조기·세탁기 전면 실사 사진",
  },
  "kimchi-fridge-lid-vs-stand-used-tips": {
    kind: "photo",
    alt: "아파트 주방 가구에 깔끔하게 배치된 4도어 냉장고와 스탠드형 김치냉장고 실사 사진",
  },
  "inverter-aircon-24h-on-vs-off-electricity": {
    kind: "diagram",
    alt: "인버터 에어컨 껐다 켰다 반복 운전과 연속 유지 운전의 소비전력 비교 그래프 도해 이미지",
  },
  "aircon-indoor-water-leak-causes": {
    kind: "photo",
    alt: "벽걸이 에어컨 실내기 커버를 열어 열교환기와 드레인 물받이를 점검하는 실사 사진",
  },
  "aircon-pipe-reuse-aluminum-vs-copper": {
    kind: "diagram",
    alt: "에어컨 동배관과 알루미늄 배관의 재사용 가능 여부를 비교한 도해 이미지",
  },
  "commercial-showcase-and-topping-fridge": {
    kind: "photo",
    alt: "카페·매장에 진열된 유리 도어 음료 쇼케이스와 테이블 냉장고 실사 사진",
  },
  "resale-value-commercial-appliances": {
    kind: "diagram",
    alt: "업소용 주방 가전의 표준 규격과 비규격 모델별 중고 재판매 가치 비교 도해 이미지",
  },
  "energy-efficiency-rating-myth-and-kwh": {
    kind: "diagram",
    alt: "에너지소비효율등급 단순 비교와 실제 월간 소비전력량(kWh) 확인 기준 도해 이미지",
  },
  "aircon-single-large-vs-multi-split": {
    kind: "diagram",
    alt: "대형 에어컨 1대 단독 설치와 중형 2대 분산 배치의 기류·전압 비교 도해 이미지",
  },
  "commercial-induction-plug-vs-breaker": {
    kind: "diagram",
    alt: "업소용 인덕션 일반 16A 콘센트 위험과 30A~40A 전용 차단기 직결 비교 도해 이미지",
  },
  "cafe-plumbing-drain-checklist": {
    kind: "diagram",
    alt: "카페 주방 직수 분기·정수필터·제빙기 배수 구배 사전 체크리스트 도해 이미지",
  },
  "commercial-fridge-repair-vs-replace": {
    kind: "diagram",
    alt: "업소용 냉장고 소모품 수리 구간과 콤프레샤·누설 중고 교체 손익분기 비교 도해 이미지",
  },
  "aircon-relocation-cost-variables": {
    kind: "diagram",
    alt: "에어컨 이전설치 시 배관 연장·앵글·매립배관 용접 추가비 변수 도해 이미지",
  },
  "neutral-wire-risk-and-licensed-electrician": {
    kind: "diagram",
    alt: "삼상 4선식 중성선(N선) 단선 시 220V 가전 380V 과전압 유입 경고 도해 이미지",
  },
  "elb-vs-mccb-breaker-trip-check": {
    kind: "diagram",
    alt: "시험 버튼 유무로 구분하는 누전차단기(ELB)와 배선용차단기(MCCB) 비교 도해 이미지",
  },
  "oled-vs-qled-led-used-tv-guide": {
    kind: "diagram",
    alt: "중고 TV 구매 전 OLED 번인 잔상과 QLED·LED 백라이트 멍 확인법 비교 도해 이미지",
  },
  "commercial-fridge-condenser-cleaning": {
    kind: "diagram",
    alt: "업소용 냉장고 하단 기계실 응축기(방열판) 먼지 막힘과 청소 전후 비교 도해 이미지",
  },
  "outdoor-unit-louver-ventilation-fire": {
    kind: "diagram",
    alt: "아파트 실외기실 루버창 닫힘 시 열기 재흡입 위험과 수평 완전 개방 비교 도해 이미지",
  },
  "aircon-removal-pump-down-piping": {
    kind: "diagram",
    alt: "에어컨 철거 시 펌프다운 냉매 회수와 동배관 끝단 밀폐 테이핑 2단계 도해 이미지",
  },
  "wash-tower-all-in-one-vs-separate-cleaning": {
    kind: "diagram",
    alt: "워시타워 직렬 배치와 세탁기·건조기 단독 병렬 배치의 수리·내림비 비교 도해 이미지",
  },
  "free-waste-pickup-15990903-vs-used-buyback": {
    kind: "photo",
    alt: "방문 매입과 무상수거 기준을 판단하기 위해 거실 스탠드 에어컨 상태를 현장에서 점검하는 실사 사진",
  },
  "store-takeover-appliances-power-checklist": {
    kind: "diagram",
    alt: "상가 인수 전 분전함 용량·배관·주방 설비 3대 체크포인트 도해 이미지",
  },
  "winter-heating-heatpump-vs-electric-heater": {
    kind: "diagram",
    alt: "인버터 냉난방기(COP 300%+)와 전기온풍기(100%) 겨울 난방 효율·전기세 비교 도해 이미지",
  },
  "aircon-2in1-vs-two-singles-home": {
    kind: "photo",
    alt: "채광 좋은 아파트 거실에 함께 설치된 스탠드·벽걸이 2in1 에어컨 실내 실사 사진",
  },
  "commercial-gas-vs-induction-kitchen-setup": {
    kind: "diagram",
    alt: "업소용 가스 화구와 전기 인덕션의 화력·전기 승압·주방 열기 비교 도해 이미지",
  },
  "commercial-gas-grill-lpg-vs-lng-nozzle": {
    kind: "diagram",
    alt: "업소용 가스기구 도시가스(LNG)와 LPG 노즐 구경 차이 및 오연결 경고 도해 이미지",
  },
  "winter-freeze-icemaker-dishwasher-heater": {
    kind: "diagram",
    alt: "겨울 한파 대비 제빙기·식기세척기·온수기 잔수 제거 및 동파 예방 3단계 도해 이미지",
  },
  "freezer-defrost-knife-puncture-risk": {
    kind: "diagram",
    alt: "직냉식 냉동고 칼·송곳 성에 제거 시 매립 냉매관 천공 경고와 안전 제상법 도해 이미지",
  },
  "fridge-kitchen-fit-vs-freestanding-clearance": {
    kind: "diagram",
    alt: "키친핏(700mm)과 프리스탠딩(850mm+) 냉장고장 깊이·방열 여유 비교 도해 이미지",
  },
  "cable-reel-power-strip-tracking-fire": {
    kind: "diagram",
    alt: "감긴 전선 릴 과열과 멀티탭 16A(2,800W) 초과·트래킹 화재 예방 도해 이미지",
  },
  "compressor-appliance-clearance-heat-dissipation": {
    kind: "diagram",
    alt: "냉장고·제빙기·실외기 등 컴프레서 가전의 벽면 최소 방열 이격 거리 도해 이미지",
  },
  "used-appliance-nameplate-lifespan-guide": {
    kind: "diagram",
    alt: "중고 가전 본체 정격 명판 제조년월 읽는 법과 공정위 부품 보유기간 기준 도해 이미지",
  },
  "aircon-refrigerant-r22-r410a-r32-guide": {
    kind: "diagram",
    alt: "에어컨 냉매 R-22·R-410A·R-32·R-454B 4세대 실린더 비교 도해 이미지",
  },
  "commercial-fryer-gas-vs-electric-k-class": {
    kind: "diagram",
    alt: "업소용 가스식·전기식 튀김기 비교와 주방 K급 소화기 비치 의무 도해 이미지",
  },
  "kitchen-hood-duct-sirocco-vs-inline-fan": {
    kind: "diagram",
    alt: "식당 주방 배기 시로코팬과 인라인팬의 정압·덕트 길이별 선정 비교 도해 이미지",
  },
  "commercial-icemaker-air-vs-water-cooled": {
    kind: "photo",
    alt: "업소용 제빙기 하부 기계실 공랭식 응축기 방열판과 내부 청소 점검부 실사 사진",
  },
  "cooling-only-vs-heat-pump-nameplate": {
    kind: "diagram",
    alt: "냉방전용 에어컨과 냉난방기(히트펌프) 제품 명판의 난방능력 표기 5초 구분 도해 이미지",
  },
  "commercial-water-heater-instant-vs-storage": {
    kind: "diagram",
    alt: "업소용 전기 순간온수기와 저장식 30~100L 온수기의 전력·밸브 관리 비교 도해 이미지",
  },
  "fridge-washer-gasket-mold-cleaning-safety": {
    kind: "diagram",
    alt: "냉장고 고무패킹 A4 용지 밀착 테스트와 드럼세탁기 곰팡이 안전 세척 도해 이미지",
  },
  "villa-old-house-drilling-angle-3kw": {
    kind: "diagram",
    alt: "빌라·구옥 에어컨 설치 전 외벽 코어 타공·실외기 앵글·주택 3kW 전기 한계 3대 점검 도해 이미지",
  },
  "store-lease-restoration-removal-dispute": {
    kind: "diagram",
    alt: "상가 퇴거 시 에어컨 타공·주방 덕트·전기 승압 원상복구 분쟁 예방 체크 도해 이미지",
  },
  "aircon-thin-copper-pipe-risks": {
    kind: "diagram",
    alt: "에어컨 0.6mm 박육관과 0.8mm 이상 KS 정품 동배관의 단면 두께·내구성 비교 도해 이미지",
  },
  "aircon-pipe-length-and-refrigerant": {
    kind: "diagram",
    alt: "에어컨 배관 최소 3m·표준 5m·장배관 연장 시 정량 냉매 보충 구간 기준 도해 이미지",
  },
  "aircon-insulation-thickness-condensation": {
    kind: "photo",
    alt: "벽걸이 에어컨 배관 보온재 마감부와 결로 점검 부위 근접 실사 사진",
  },
  "one-room-used-appliance-set-guide": {
    kind: "photo",
    alt: "원룸과 신혼집 공간에 맞춘 중고 냉장고·세탁기·벽걸이 에어컨 풀세트 배치 실사 사진",
  },
  "window-portable-vs-wall-aircon": {
    kind: "photo",
    alt: "창문 틀에 거치한 창문형 에어컨과 벽걸이 에어컨 설치 구조를 비교하는 실내 실사 사진",
  },
  "used-appliance-tax-invoice-vat-guide": {
    kind: "photo",
    alt: "업소용 스테인리스 주방 냉장고와 창업 세무 증빙·전자세금계산서 정리를 보여주는 실사 사진",
  },
  "commercial-aircon-refrigerant-management-guide": {
    kind: "diagram",
    alt: "업소용·중대형 시스템 에어컨의 배관 정량 관리와 R-32 환기 안전 기준 도해 이미지",
  },
  "appliance-watt-amp-kwh-spec-guide": {
    kind: "photo",
    alt: "단상 220V 벽면 콘센트에 연결된 스탠드 에어컨 전류(A)와 소비전력(W)을 점검하는 현장 실사 사진",
  },
  "summer-aircon-precheck-and-odor-guide": {
    kind: "photo",
    alt: "여름 첫 가동 전 벽걸이 에어컨 극세필터를 분리해 먼지와 쉰내 원인을 점검하는 실사 사진",
  },
  "used-appliance-delivery-day-checklist": {
    kind: "photo",
    alt: "배송 설치 당일 냉장고 뒷벽 방열 간격과 수평계·줄자 실측을 확인하는 실내 실사 사진",
  },
};

const SLUG_THUMBNAIL_MAP: Record<string, ResolvedGuideThumbnail> = Object.fromEntries(
  Object.entries(RAW_SLUG_THUMBNAIL_MAP).map(([slug, entry]) => [
    slug,
    {
      ...buildGuideThumbnailVariantPaths(slug),
      alt: entry.alt,
      kind: entry.kind,
    },
  ])
);

const CATEGORY_FALLBACK_POOL: Record<
  InfoGuideCategory,
  readonly ResolvedGuideThumbnail[]
> = {
  "에어컨 · 냉난방": [
    SLUG_THUMBNAIL_MAP["fixed-speed-vs-inverter-aircon"],
    SLUG_THUMBNAIL_MAP["why-ceiling-aircon-install-costs-more"],
    SLUG_THUMBNAIL_MAP["what-is-pcb-and-why-it-fails"],
  ],
  "냉장고 · 세탁기": [
    SLUG_THUMBNAIL_MAP["fridge-warm-not-cooling-defrost"],
    SLUG_THUMBNAIL_MAP["top-load-vs-front-load-washer-used-tips"],
    SLUG_THUMBNAIL_MAP["heat-pump-vs-heater-dryer-used-tips"],
  ],
  "업소용 주방설비": [
    SLUG_THUMBNAIL_MAP["commercial-45box-direct-vs-fan-cooling"],
    SLUG_THUMBNAIL_MAP["commercial-showcase-and-topping-fridge"],
    SLUG_THUMBNAIL_MAP["commercial-icemaker-not-freezing-causes"],
  ],
  "전기 · 시공 · 반입": [
    SLUG_THUMBNAIL_MAP["voltage-220v-vs-380v"],
    SLUG_THUMBNAIL_MAP["ladder-truck-and-clearance"],
    SLUG_THUMBNAIL_MAP["electricity-bill-capacity-and-kepco"],
  ],
  "구매 · 매입 · 창업": [
    SLUG_THUMBNAIL_MAP["appliance-buyback-no-deduction-guide"],
    SLUG_THUMBNAIL_MAP["why-used-over-new-and-store-over-p2p"],
    SLUG_THUMBNAIL_MAP["startup-closure-docs-and-power"],
  ],
};

export function resolveGuideThumbnail(article: {
  slug: string;
  number: number;
  category: InfoGuideCategory;
  title: string;
  heroImage?: InfoGuideHeroImage;
}): ResolvedGuideThumbnail {
  // 1순위: 게시글별 1:1 고유 메인 이미지 및 멀티비율·OG 변형
  const bySlug = SLUG_THUMBNAIL_MAP[article.slug];
  if (bySlug) {
    return bySlug;
  }

  if (article.heroImage?.src) {
    const fallbackVariants = buildGuideThumbnailVariantPaths(article.slug);
    return {
      ...fallbackVariants,
      src: article.heroImage.src,
      alt: article.heroImage.alt || article.title,
      kind: "photo",
    };
  }

  const pool = CATEGORY_FALLBACK_POOL[article.category];
  return pool[Math.abs(article.number) % pool.length];
}
