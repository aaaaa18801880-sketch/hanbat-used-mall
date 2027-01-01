// 파일 경로: scripts/verify-predeploy.mjs
// 실행 방법: node scripts/verify-predeploy.mjs

import fs from "fs";
import path from "path";

const ROOT = process.cwd();

function fileExists(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

function readFileSafe(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return "";
  return fs.readFileSync(full, "utf8");
}

function runPredeployChecks() {
  console.log("=========================================================");
  console.log("🚀 한밭중고전자 배포 전 최종 정적·보안·SEO 무결성 검증");
  console.log("=========================================================\n");

  let passed = 0;
  let total = 0;

  function check(title, ok, hint = "") {
    total++;
    if (ok) {
      passed++;
      console.log(`✅ [PASS] ${title}`);
    } else {
      console.error(`❌ [FAIL] ${title}${hint ? ` -> ${hint}` : ""}`);
    }
  }

  check(
    "1. 잘못된 경로의 app/api/[id] 폴더가 존재하지 않음",
    !fileExists("app/api/[id]/route.ts"),
    "app/api/[id] 폴더를 삭제하고 app/api/inquiries/[id]/route.ts만 남겨두세요."
  );

  const inqDetailRoute = readFileSafe("app/api/inquiries/[id]/route.ts");
  check(
    "2. 문의 단건 API(app/api/inquiries/[id]/route.ts)에 POST/PATCH/DELETE 핸들러 정상 존재",
    fileExists("app/api/inquiries/[id]/route.ts") &&
      inqDetailRoute.includes("export async function POST") &&
      inqDetailRoute.includes("export async function PATCH") &&
      inqDetailRoute.includes("export async function DELETE"),
    "app/api/inquiries/[id]/route.ts에 목록 코드가 잘못 덮어써지지 않았는지 확인하세요."
  );

  const twConfig = readFileSafe("tailwind.config.js");
  check(
    "3. tailwind.config.js에 ./lib/** 및 ./components/** 스캔 경로 포함",
    twConfig.includes("./lib/") && twConfig.includes("./components/")
  );

  const analyzeProd = readFileSafe("app/api/analyze-product/route.ts");
  const analyzeDeliv = readFileSafe("app/api/analyze-delivery/route.ts");
  check(
    "4. Gemini 상품/배송 분석 API에 gemini-3.8-flash 유지, gemini-2.5-flash 폴백 및 관리자 검증 포함",
    analyzeProd.includes("gemini-3.8-flash") &&
      analyzeProd.includes("gemini-2.5-flash") &&
      analyzeProd.includes("verifyAdminRequest") &&
      analyzeDeliv.includes("gemini-3.8-flash") &&
      analyzeDeliv.includes("gemini-2.5-flash") &&
      !analyzeDeliv.includes("gemini-3.5-flash") &&
      analyzeDeliv.includes("verifyAdminRequest"),
    "analyze-delivery의 폴백 모델명이 gemini-2.5-flash인지 확인하세요."
  );

  check(
    "5. 서브 페이지(/gallery, /inquiry, /purchase, /admin) 레이아웃 메타데이터 분리",
    fileExists("app/gallery/layout.tsx") &&
      fileExists("app/inquiry/layout.tsx") &&
      fileExists("app/purchase/layout.tsx") &&
      fileExists("app/admin/layout.tsx")
  );

  check(
    "6. 404(app/not-found.tsx) 및 오류 복구(app/error.tsx) 페이지 존재 확인",
    fileExists("app/not-found.tsx") && fileExists("app/error.tsx")
  );

  const prodDetailPage = readFileSafe("app/[id]/page.tsx");
  const prodCardComp = readFileSafe("components/products/product-card.tsx");
  check(
    "7. 상품 상세 페이지(app/[id]/page.tsx) 및 상품 카드(components/products/product-card.tsx) 컴포넌트 무결성 확인",
    prodDetailPage.includes("export default async function ProductDetailPage") &&
      prodDetailPage.includes("export async function generateMetadata") &&
      prodCardComp.includes("export function ProductCard"),
    "상품 상세 페이지 또는 ProductCard 컴포넌트가 다른 코드로 덮어써지지 않았는지 확인하세요."
  );

  const rootLayout = readFileSafe("app/layout.tsx");
  const seoSchema = readFileSafe("lib/seo-schema.ts");
  check(
    "8. Google Site Name(WebSite 스키마) 및 다중 해상도 브랜드 파비콘 존재 확인",
    seoSchema.includes("export function buildWebsiteJsonLd") &&
      seoSchema.includes('"@type": "WebSite"') &&
      rootLayout.includes("buildWebsiteJsonLd()") &&
      rootLayout.includes("serializeJsonLd(websiteJsonLd)") &&
      rootLayout.includes("STORE.name") &&
      fileExists("public/favicon.ico") &&
      fileExists("app/favicon.ico") &&
      fileExists("public/icon-192.png") &&
      fileExists("public/icon-512.png") &&
      fileExists("app/apple-icon.png"),
    "구글 검색용 파비콘 및 WebSite 스키마(lib/seo-schema.ts ↔ app/layout.tsx)가 정상 구성되었는지 확인하세요."
  );

  check(
    "9. AI 검색(GEO/AEO) 피드(/llms.txt, /llms-full.txt) 및 비교 가이드 컴포넌트 무결성 확인",
    fileExists("app/llms.txt/route.ts") &&
      fileExists("app/llms-full.txt/route.ts") &&
      fileExists("components/home/ai-recommendation-guide-section.tsx"),
    "AI 검색 추천용 피드 라우트 및 비교 컴포넌트가 존재하는지 확인하세요."
  );

  check(
    "10. 구글 검색 대표 썸네일(public/og-image.jpg) 및 SVG 파비콘(public/favicon.svg) 무결성 확인",
    fileExists("public/og-image.jpg") &&
      fileExists("public/og-image.png") &&
      fileExists("public/favicon.svg") &&
      rootLayout.includes("og-image.jpg") &&
      seoSchema.includes("export function buildOrganizationJsonLd") &&
      seoSchema.includes('"@type": "Organization"') &&
      rootLayout.includes("buildOrganizationJsonLd()") &&
      rootLayout.includes("serializeJsonLd(organizationJsonLd)"),
    "public/og-image.jpg 생성 및 Organization 스키마(lib/seo-schema.ts ↔ app/layout.tsx)를 확인하세요."
  );

  console.log("\n=========================================================");
  console.log(`검증 완료: ${passed} / ${total} 항목 통과`);
  console.log("=========================================================");

  if (passed < total) {
    process.exit(1);
  }
}

runPredeployChecks();