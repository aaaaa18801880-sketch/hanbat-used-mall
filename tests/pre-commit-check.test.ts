import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import {
  findBlockedStagedFiles,
  hasUiTokenStagedFiles,
} from "../scripts/pre-commit-check.mjs";

const ROOT = process.cwd();

test("shared .agents/skills manifests exist with required frontmatter", () => {
  for (const skillName of ["hanbat-ui-edit", "hanbat-verify"]) {
    const skillPath = path.join(ROOT, ".agents", "skills", skillName, "SKILL.md");
    assert.ok(fs.existsSync(skillPath), `Missing skill manifest: ${skillPath}`);
    const content = fs.readFileSync(skillPath, "utf8");
    assert.match(content, /^---\r?\n[\s\S]*?name:\s*hanbat-/);
    assert.match(content, /description:/);
  }
  assert.ok(fs.existsSync(path.join(ROOT, ".githooks", "pre-commit")));
});

test("findBlockedStagedFiles blocks .env secrets and giant bundles while allowing .env.example", () => {
  const blocked = findBlockedStagedFiles([
    ".env",
    ".env.local",
    ".env.example",
    "한밭중고전자_전체코드.md",
    "AIS/bundle.xml",
    "아르곤_디자인.html",
    "app/page.tsx",
  ]);

  assert.equal(blocked.length, 5);
  assert.ok(blocked.some((m) => m.startsWith(".env ")));
  assert.ok(blocked.some((m) => m.startsWith(".env.local ")));
  assert.ok(!blocked.some((m) => m.includes(".env.example")));
  assert.ok(!blocked.some((m) => m.includes("app/page.tsx")));
});

test("hasUiTokenStagedFiles triggers only when UI or design-token files are staged", () => {
  assert.equal(hasUiTokenStagedFiles(["app/page.tsx"]), true);
  assert.equal(hasUiTokenStagedFiles(["components/products/product-card.tsx"]), true);
  assert.equal(hasUiTokenStagedFiles(["tailwind.config.js"]), true);
  assert.equal(hasUiTokenStagedFiles(["app/globals.css"]), true);
  assert.equal(hasUiTokenStagedFiles(["lib/ui.tsx"]), true);

  assert.equal(hasUiTokenStagedFiles(["app/api/products/route.ts"]), false);
  assert.equal(hasUiTokenStagedFiles(["lib/site.ts", "README.md"]), false);
  assert.equal(hasUiTokenStagedFiles(["AGENTS.md", ".agents/skills/hanbat-verify/SKILL.md"]), false);
});
