// 파일 경로: app/inquiry/page.tsx
import React from "react";
import { fetchInitialPublicInquiries } from "../../lib/server-inquiries";
import {
  InquiryBoardClient,
  type Inquiry,
} from "../../components/inquiry/inquiry-board-client";

// 문의 등록/수정/삭제 시 즉시 revalidatePath("/inquiry")가 호출되므로 60초 단기 재검증 제거 (2시간 주기)
export const revalidate = 7200;

export default async function InquiryBoardPage() {
  const { inquiries, loaded } = await fetchInitialPublicInquiries(200);

  return (
    <InquiryBoardClient
      initialInquiries={inquiries as Inquiry[]}
      initialLoaded={loaded}
    />
  );
}
