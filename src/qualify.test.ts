import { test, expect } from "vitest";
import { qualify } from "./qualify";
const a = {
  id: 1,
  sourceUrl: "https://example.com/listing/1",
  transactionType: "rent",
  district: "Al Sadd",
  propertyType: "apartment",
  bedrooms: 2,
  priceQar: 5100,
  furnishing: "furnished",
};
const d = {
  id: 2,
  status: "live",
  sourceUrl: "https://example.com/post/2",
  transactionType: "rent",
  targetAreas: '["Al Sadd"]',
  propertyType: "apartment",
  bedroomsMin: 2,
  bedroomsMax: 2,
  budgetMaxQar: 5200,
  requiredFurnishing: "furnished",
};
test.each([
  { status: "historical" },
  { status: "disqualified" },
  { transactionType: "sale" },
  { budgetMaxQar: 5000 },
  { bedroomsMin: 3 },
  { targetAreas: '["Doha"]' },
  { propertyType: "office" },
  { requiredFurnishing: "unfurnished" },
  { sourceUrl: null },
  { researchOnly: true },
  { ownerOnly: true },
])("reject incompatible or ineligible records: %j", (patch) =>
  expect(qualify(a, { ...d, ...patch })).toBeNull(),
);
test("unknown terms earn no corresponding evidence credit", () => {
  const m = qualify(a, {
    ...d,
    budgetMaxQar: null,
    bedroomsMin: null,
    bedroomsMax: null,
  });
  expect(m.priceScore).toBe(0);
  expect(m.bedroomScore).toBe(0);
  expect(m.tier).toBe("review");
});
test("starting price is not confirmed unit rent", () =>
  expect(qualify({ ...a, priceFrom: true }, d).priceScore).toBe(0));
test("stated criteria fit and explicit both mode", () =>
  expect(qualify(a, { ...d, transactionType: "both" }).totalScore).toBe(100));
test("exclude stale, future and undated source claims", () => {
  const now = Date.UTC(2026, 11, 8, 12);
  for (const postedDate of ["1 May 2026", "1 Jan 2027", "Unknown"])
    expect(qualify(a, { ...d, postedDate }, now)).toBeNull();
  expect(qualify(a, { ...d, publishedOn: "2026-12-07" }, now)).not.toBeNull();
});
test("small explicit budget is a hard ceiling", () =>
  expect(qualify(a, { ...d, budgetMaxQar: 1000 })).toBeNull());
