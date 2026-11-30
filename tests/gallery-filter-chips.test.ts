import test from "node:test";
import assert from "node:assert/strict";
import { buildActiveGalleryFilterChips } from "../lib/gallery-filter";

test("buildActiveGalleryFilterChips returns empty list for default gallery state", () => {
  const chips = buildActiveGalleryFilterChips({
    activeCategory: "전체",
    search: "   ",
    statusFilter: "all",
    voltageFilter: "all",
    priceRange: "all",
    hasPricedProducts: true,
  });
  assert.deepEqual(chips, []);
});

test("buildActiveGalleryFilterChips includes all active filter dimensions in deterministic order", () => {
  const chips = buildActiveGalleryFilterChips({
    activeCategory: "에어컨/냉난방기",
    search: "  삼성  ",
    statusFilter: "selling",
    voltageFilter: "380v",
    priceRange: "30to70",
    hasPricedProducts: true,
  });
  assert.deepEqual(
    chips.map((c) => ({ key: c.key, label: c.label })),
    [
      { key: "category", label: "에어컨/냉난방기" },
      { key: "search", label: "'삼성'" },
      { key: "status", label: "판매중만" },
      { key: "voltage", label: "삼상 380V" },
      { key: "price", label: "30만 ~ 70만원" },
    ]
  );
});

test("buildActiveGalleryFilterChips omits priceRange when hasPricedProducts is false", () => {
  const chips = buildActiveGalleryFilterChips({
    activeCategory: "냉장고",
    search: "",
    statusFilter: "all",
    voltageFilter: "all",
    priceRange: "under30",
    hasPricedProducts: false,
  });
  assert.deepEqual(
    chips.map((c) => c.key),
    ["category"]
  );
});
