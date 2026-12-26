#!/usr/bin/env node
/**
 * 배포 직후 신규·갱신 가이드 URL을 IndexNow(네이버·빙·얀덱스 공용)에 즉시 제출하는 CLI 스크립트
 * 사용법:
 *   node --import ./tests/register-ts.mjs scripts/submit-indexnow-guides.mjs [--since=2026-12-26 | --all] [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import { INFO_GUIDE_ARTICLES } from "../lib/info-guides.ts";
import { submitIndexNowUrls, normalizeIndexNowUrls, getIndexNowKey } from "../lib/indexnow.ts";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(process.cwd(), ".env.local"));
loadEnvFile(path.join(process.cwd(), ".env"));

const args = process.argv.slice(2);
const isDryRun = args.includes("--dry-run");
const submitAll = args.includes("--all");
const sinceArg = args.find((a) => a.startsWith("--since="));
const sinceDate = sinceArg ? sinceArg.slice("--since=".length) : "2026-12-26";

const targetGuides = submitAll
  ? INFO_GUIDE_ARTICLES
  : INFO_GUIDE_ARTICLES.filter((a) => a.updatedAt >= sinceDate);

const rawPaths = [
  "/guide",
  "/gallery",
  "/quote",
  "/purchase",
  ...targetGuides.map((a) => `/guide/${a.slug}`),
];

const normalized = normalizeIndexNowUrls(rawPaths);

console.log(
  JSON.stringify(
    {
      mode: submitAll ? "all" : `since:${sinceDate}`,
      dryRun: isDryRun,
      keyConfigured: Boolean(getIndexNowKey()),
      urlCount: normalized.length,
      sampleUrls: normalized.slice(0, 8),
    },
    null,
    2
  )
);

if (isDryRun) {
  process.exit(0);
}

const result = await submitIndexNowUrls(normalized, { timeoutMs: 8000 });
console.log("IndexNow result:", JSON.stringify(result, null, 2));

if (!result.submitted && result.reason !== "not_configured") {
  process.exit(1);
}
