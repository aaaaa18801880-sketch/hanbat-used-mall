import test from "node:test";
import assert from "node:assert/strict";
import {
  getIndexNowKey,
  normalizeIndexNowUrls,
  submitIndexNowUrls,
} from "../lib/indexnow";
import { STORE } from "../lib/site";

test("getIndexNowKey validates key length and charset strictly", () => {
  assert.equal(getIndexNowKey(""), null);
  assert.equal(getIndexNowKey("short"), null);
  assert.equal(getIndexNowKey("bad key with spaces"), null);
  assert.equal(getIndexNowKey("valid-indexnow-key-123456"), "valid-indexnow-key-123456");
});

test("normalizeIndexNowUrls keeps only deduplicated public same-origin HTML URLs", () => {
  const urls = normalizeIndexNowUrls([
    "/",
    "/",
    "/gallery",
    "/admin",
    "/api/products",
    "/sitemap.xml",
    "/indexnow.txt",
    "https://evil.example.com/phish",
    `${STORE.url}/aircon#top`,
  ]);

  assert.deepEqual(urls, [
    `${STORE.url}/`,
    `${STORE.url}/gallery`,
    `${STORE.url}/aircon`,
  ]);
});

test("submitIndexNowUrls skips safely when key is missing and posts valid payload when configured", async () => {
  const skipped = await submitIndexNowUrls(["/"], { key: "" });
  assert.deepEqual(skipped, {
    submitted: false,
    skipped: true,
    reason: "not_configured",
    count: 0,
  });

  let capturedUrl = "";
  let capturedBody: Record<string, unknown> | null = null;
  const mockFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedBody = JSON.parse(String(init?.body || "{}"));
    return new Response(null, { status: 202 });
  }) as typeof fetch;

  const sent = await submitIndexNowUrls(["/", "/gallery", "/admin"], {
    key: "hanbat-key-2026-abcdef",
    fetchImpl: mockFetch,
  });

  assert.deepEqual(sent, {
    submitted: true,
    statusCode: 202,
    count: 2,
  });
  assert.equal(capturedUrl, "https://api.indexnow.org/indexnow");
  assert.deepEqual(capturedBody, {
    host: new URL(STORE.url).host,
    key: "hanbat-key-2026-abcdef",
    keyLocation: `${STORE.url}/indexnow.txt`,
    urlList: [`${STORE.url}/`, `${STORE.url}/gallery`],
  });
});

test("submitIndexNowUrls handles HTTP and network errors without throwing", async () => {
  const httpFail = await submitIndexNowUrls(["/"], {
    key: "hanbat-key-2026-abcdef",
    fetchImpl: (async () => new Response("rate limit", { status: 429 })) as typeof fetch,
  });
  assert.deepEqual(httpFail, {
    submitted: false,
    reason: "http_error",
    statusCode: 429,
    count: 1,
  });

  const netFail = await submitIndexNowUrls(["/"], {
    key: "hanbat-key-2026-abcdef",
    fetchImpl: (async () => {
      throw new Error("timeout");
    }) as typeof fetch,
  });
  assert.deepEqual(netFail, {
    submitted: false,
    reason: "network_error",
    count: 1,
  });
});
