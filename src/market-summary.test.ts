import { test, expect } from "vitest";
import { marketQuote } from "./market-summary";
test("district snapshot keeps rental, starting and sale price series separate", () => {
  const listings = [
    { transactionType: "rent", priceQar: 5000 },
    { transactionType: "rent", priceQar: 7000 },
    { transactionType: "rent", priceQar: 4000, priceFrom: true },
    { transactionType: "sale", priceQar: 800000 },
  ];
  expect(marketQuote(listings, "rent")).toEqual({ median: 6000, count: 2 });
  expect(marketQuote(listings, "rent", true)).toEqual({
    median: 4000,
    count: 1,
  });
  expect(marketQuote(listings, "sale")).toEqual({ median: 800000, count: 1 });
  expect(marketQuote([], "rent")).toEqual({ median: null, count: 0 });
});
