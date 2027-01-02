// 파일 경로: app/sell/page.tsx
import { permanentRedirect } from "next/navigation";
import { appendPreservedTrackingQuery } from "../../lib/attribution";

export default async function SellRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(resolved)) {
    if (typeof value === "string" && value) {
      params.set(key, value);
    } else if (Array.isArray(value) && value[0]) {
      params.set(key, value[0]);
    }
  }
  permanentRedirect(appendPreservedTrackingQuery("/purchase", params));
}
