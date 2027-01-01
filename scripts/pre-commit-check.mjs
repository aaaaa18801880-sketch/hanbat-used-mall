// 파일 경로: scripts/pre-commit-check.mjs
// Git pre-commit 초경량 검사:
// 1) .env 비밀 파일·대용량 번들 스테이징 차단
// 2) UI/토큰 파일 변경 시에만 scripts/check-design-tokens.mjs(~0.5s) 실행
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const GIANT_BUNDLE_PATTERNS = [
  /(?:^|\/)아르곤_디자인\.[^/]+$/,
  /(?:^|\/)한밭중고전자_전체코드\.md$/,
  /(?:^|\/)AIS\/.+$/,
  /(?:^|\/)audit-ais-[^/]+\.txt$/,
];

const SECRET_ENV_PATTERN = /(?:^|\/)\.env(?:\.[^/]+)?$/;

export function normalizeStagedPath(filePath) {
  return String(filePath ?? "").trim().replace(/\\/g, "/");
}

export function findBlockedStagedFiles(stagedFiles) {
  const blocked = [];
  for (const raw of stagedFiles) {
    const rel = normalizeStagedPath(raw);
    if (!rel) continue;

    const baseName = path.posix.basename(rel);
    if (SECRET_ENV_PATTERN.test(rel) && baseName !== ".env.example") {
      blocked.push(`${rel} (비밀 환경변수 파일 커밋 금지)`);
      continue;
    }

    if (GIANT_BUNDLE_PATTERNS.some((re) => re.test(rel))) {
      blocked.push(`${rel} (대용량 번들 파일 커밋 금지)`);
    }
  }
  return blocked;
}

export function hasUiTokenStagedFiles(stagedFiles) {
  return stagedFiles.some((raw) => {
    const rel = normalizeStagedPath(raw);
    if (!rel) return false;
    if (rel === "tailwind.config.js" || rel === "app/globals.css" || rel === "lib/ui.tsx") {
      return true;
    }
    if ((rel.startsWith("app/") || rel.startsWith("components/")) && !rel.startsWith("app/api/")) {
      return /\.(tsx|ts|css)$/.test(rel);
    }
    return false;
  });
}

function getStagedFiles(cwd) {
  const res = spawnSync(
    "git",
    [
      "-c",
      "core.quotepath=false",
      "diff",
      "--cached",
      "--name-only",
      "--diff-filter=ACMR",
    ],
    {
      cwd,
      encoding: "utf8",
    }
  );
  if (res.status !== 0) return [];
  return res.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function main() {
  const cwd = process.cwd();
  const stagedFiles = getStagedFiles(cwd);
  if (stagedFiles.length === 0) process.exit(0);

  const blocked = findBlockedStagedFiles(stagedFiles);
  if (blocked.length > 0) {
    console.error("❌ [pre-commit] 커밋 차단 대상 파일이 스테이징되었습니다:");
    for (const item of blocked) console.error(`  - ${item}`);
    process.exit(1);
  }

  if (hasUiTokenStagedFiles(stagedFiles)) {
    const tokenScript = path.join(cwd, "scripts", "check-design-tokens.mjs");
    if (fs.existsSync(tokenScript)) {
      const res = spawnSync(process.execPath, [tokenScript], {
        cwd,
        stdio: "inherit",
      });
      if (res.status !== 0) {
        process.exit(res.status ?? 1);
      }
    }
  }

  process.exit(0);
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main();
}
