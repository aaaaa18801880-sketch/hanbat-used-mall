import test from "node:test";
import assert from "node:assert/strict";
import {
  mergeRestoredQuoteBasket,
  type QuoteBasketItem,
} from "../lib/site";

function makeItem(id: string, quantity = 1): QuoteBasketItem {
  return {
    id,
    title: `상품 ${id}`,
    category: "냉장고",
    price: 300000,
    status: "판매중",
    quantity,
  };
}

test("mergeRestoredQuoteBasket restores cleared snapshot with exact order and quantities", () => {
  const snapshot = [makeItem("a", 2), makeItem("b", 1)];
  const restored = mergeRestoredQuoteBasket([], snapshot);
  assert.deepEqual(
    restored.map((item) => ({ id: item.id, quantity: item.quantity })),
    [
      { id: "a", quantity: 2 },
      { id: "b", quantity: 1 },
    ]
  );
});

test("mergeRestoredQuoteBasket deduplicates IDs and preserves newly added items", () => {
  const snapshot = [makeItem("a", 1), makeItem("b", 3)];
  const current = [makeItem("b", 1), makeItem("c", 2)];
  const restored = mergeRestoredQuoteBasket(current, snapshot);
  assert.deepEqual(
    restored.map((item) => ({ id: item.id, quantity: item.quantity })),
    [
      { id: "a", quantity: 1 },
      { id: "b", quantity: 3 },
      { id: "c", quantity: 2 },
    ]
  );
});

test("mergeRestoredQuoteBasket clamps invalid quantities and enforces maxItems cap", () => {
  const snapshot = [makeItem("a", 0), makeItem("b", 150), makeItem("c", 2)];
  const restored = mergeRestoredQuoteBasket([makeItem("d", 1)], snapshot, 3);
  assert.equal(restored.length, 3);
  assert.deepEqual(
    restored.map((item) => ({ id: item.id, quantity: item.quantity })),
    [
      { id: "a", quantity: 1 },
      { id: "b", quantity: 99 },
      { id: "c", quantity: 2 },
    ]
  );
});
