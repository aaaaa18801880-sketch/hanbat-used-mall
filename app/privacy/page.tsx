// 파일 경로: app/privacy/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { STORE, telHref } from "../../lib/site";
import { SiteHeader, SiteFooter, MobileCtaBar } from "../../lib/ui";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: `대전 ${STORE.name}(hanbatmall.com) 홈페이지의 중고가전 구매·방문 매입 견적 상담, 비밀글 본인 확인, 첨부 사진 비공개 관리, 개인정보 수집·이용 목적과 보유·파기 절차 및 보호책임자 안내를 투명하게 공개하는 개인정보처리방침입니다.`,
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: `개인정보처리방침 | ${STORE.name}`,
    description: `대전 ${STORE.name}(hanbatmall.com) 홈페이지의 중고가전 구매·방문 매입 견적 상담, 비밀글 본인 확인, 첨부 사진 비공개 관리, 개인정보 수집·이용 목적과 보유·파기 절차 및 보호책임자 안내를 투명하게 공개하는 개인정보처리방침입니다.`,
    url: "/privacy",
    type: "website",
  },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-hb-ink flex flex-col">
      <SiteHeader />

      {/* 상단 에디토리얼 마스트헤드 */}
      <section className="bg-hb-canvas border-b border-hb-border pt-7 pb-7 sm:pt-10 sm:pb-9">
        <div className="hb-container">
          <div className="mx-auto max-w-3xl">
            <nav
              aria-label="페이지 경로"
              className="flex items-center gap-1.5 text-hb-xs text-hb-text-muted mb-3"
            >
              <Link
                href="/"
                className="hover:text-hb-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                홈
              </Link>
              <span aria-hidden="true">/</span>
              <span
                className="font-medium text-hb-text-secondary"
                aria-current="page"
              >
                개인정보처리방침
              </span>
            </nav>

            <h1 className="text-hb-2xl sm:text-hb-3xl font-semibold text-hb-ink tracking-tight leading-[1.2] break-keep [text-wrap:balance]">
              개인정보처리방침
            </h1>
            <p className="mt-1.5 text-hb-sm sm:text-hb-base text-hb-text-secondary leading-relaxed break-keep">
              {STORE.name} 홈페이지의 개인정보 수집·이용, 비밀글 보호 및 파기 절차를 안내합니다.
            </p>
          </div>
        </div>
      </section>

      <main
        id="main-content"
        tabIndex={-1}
        className="hb-container py-10 sm:py-14 pb-16 sm:pb-24 flex-1 focus:outline-none"
      >
        <div className="mx-auto max-w-3xl space-y-8 text-hb-sm leading-[1.75] text-hb-text-secondary break-keep">
          <p>
            <strong className="font-semibold text-hb-ink">{STORE.name}</strong>(이하
            &ldquo;회사&rdquo;)는 개인정보보호법 등 관련 법령에 따라 이용자의
            개인정보를 보호하고, 이와 관련한 고충을 신속하고 원활하게 처리할 수
            있도록 다음과 같이 개인정보처리방침을 수립·공개합니다.
          </p>

          <section className="space-y-2.5 pt-7 border-t border-hb-border">
            <h2 className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink">
              1. 개인정보의 수집 및 이용 목적
            </h2>
            <p>회사는 다음의 목적을 위하여 최소한의 개인정보를 처리합니다.</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                중고가전 및 업소용 기기 구매 상담, 재고 확인, 배송·설치 견적 안내
              </li>
              <li>
                고객 보유 가전·주방기기의 방문 매입 견적 산정 및 수거 일정 조율
              </li>
              <li>
                문의게시판 비밀글 본인 확인, 진행 상태 조회 및 관리자 답변 안내
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 pt-7 border-t border-hb-border">
            <h2 className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink">
              2. 수집하는 개인정보의 항목
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="font-semibold text-hb-ink">필수항목:</strong> 성함(또는
                상호명), 연락처(전화번호), 게시글 조회용 비밀번호(암호화 해시
                저장), 문의 제목 및 상세 내용
              </li>
              <li>
                <strong className="font-semibold text-hb-ink">선택항목:</strong> 제품
                카테고리, 모델명, 외관·작동 상태 등급, 방문 수거 또는 배송 희망
                지역, 제품 첨부 사진
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 pt-7 border-t border-hb-border">
            <h2 className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink">
              3. 개인정보의 보유 및 이용기간
            </h2>
            <p>
              회사는 원칙적으로 개인정보 수집 및 이용 목적이 달성된 후에는 해당
              정보를 지체 없이 파기합니다. 또한 이용자는 문의게시판에서 본인이
              설정한 비밀번호를 통해 언제든지 직접 게시글과 첨부 정보를 삭제할 수
              있습니다. 단, 관계법령에 의해 보존할 필요가 있는 경우 법령이 정한
              기간 동안 보관합니다.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-hb-sm text-hb-text-secondary">
              <li>계약 또는 청약철회 등에 관한 기록: 5년</li>
              <li>대금결제 및 재화 등의 공급에 관한 기록: 5년</li>
              <li>소비자의 불만 또는 분쟁처리에 관한 기록: 3년</li>
            </ul>
          </section>

          <section className="space-y-2.5 pt-7 border-t border-hb-border">
            <h2 className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink">
              4. 개인정보의 제3자 제공 및 안전성 확보 조치
            </h2>
            <p>
              회사는 이용자의 개인정보를 원칙적으로 외부에 제공하지 않으며,
              문의게시판 공개 목록에서는 작성자 성함을 마스킹 처리하고 연락처와
              본문을 비공개로 보호합니다. 조회용 비밀번호는 서버에서 단방향
              암호화(scrypt 해시)하여 저장합니다.
            </p>
            <p>
              사이트 이용 통계와 광고 성과 측정을 위해 Google Analytics 4,
              네이버 검색광고 전환 스크립트(WCS), 당근 픽셀 등 비식별 분석
              도구의 쿠키가 사용될 수 있으며, 이용자는 브라우저 설정에서 쿠키
              저장을 거부할 수 있습니다.
            </p>
          </section>

          <section className="space-y-3 pt-7 border-t border-hb-border">
            <h2 className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink">
              5. 개인정보 보호책임자 안내
            </h2>
            <dl className="border-y border-hb-border divide-y divide-hb-border text-hb-sm">
              <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-4 py-3">
                <dt className="font-medium text-hb-text-muted">상호</dt>
                <dd className="text-hb-ink">
                  {STORE.name} (대표: {STORE.ceo})
                </dd>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-4 py-3">
                <dt className="font-medium text-hb-text-muted">
                  개인정보 보호책임자
                </dt>
                <dd className="text-hb-ink">{STORE.privacyOfficer}</dd>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-4 py-3">
                <dt className="font-medium text-hb-text-muted">대표 전화</dt>
                <dd>
                  <a
                    href={telHref(STORE.tel)}
                    className="font-semibold text-hb-ink underline decoration-hb-border-strong underline-offset-4 hover:text-hb-brand-text hover:decoration-hb-brand-text transition-colors tabular-nums rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    {STORE.tel}
                  </a>
                </dd>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-4 py-3">
                <dt className="font-medium text-hb-text-muted">사업장 주소</dt>
                <dd className="text-hb-ink break-keep">
                  {STORE.roadAddress} (지번: {STORE.jibunAddress},{" "}
                  {STORE.addressNote})
                </dd>
              </div>
            </dl>
          </section>

          <div className="pt-6 border-t border-hb-border flex flex-wrap items-center justify-between gap-4 text-hb-sm text-hb-text-muted">
            <span className="tabular-nums">시행일자: 2026년 1월 1일</span>
            <Link href="/" className="hb-btn-primary h-10 px-5 text-hb-sm">
              홈으로 돌아가기
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
      <MobileCtaBar />
    </div>
  );
}
