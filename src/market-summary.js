// Advertised prices only. Starting prices and fixed asks have distinct series.
export function marketQuote(listings, tx, from = false) {
  const values = listings
    .filter(
      (a) =>
        a.transactionType === tx &&
        Boolean(a.priceFrom) === from &&
        Number.isFinite(a.priceQar) &&
        a.priceQar > 0,
    )
    .map((a) => a.priceQar)
    .sort((a, b) => a - b);
  const n = values.length;
  return {
    count: n,
    median: n
      ? (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2
      : null,
  };
}
