// Evidence coverage, not a probability. Never silently convert unknown districts to Doha.
export function qualify(a, d, today = Date.now()) {
  if (d.postedDate || d.publishedOn) {
    const ds =
      d.publishedOn || d.postedDate.match(/^\d{1,2} [A-Za-z]{3} \d{4}/)?.[0];
    const date = ds ? Date.parse(ds + " 00:00:00 GMT") : NaN;
    const stamp = d.publishedOn
      ? Date.parse(d.publishedOn + "T00:00:00Z")
      : date;
    if (
      !Number.isFinite(stamp) ||
      stamp > today ||
      today - stamp >= 91 * 86400000
    )
      return null;
  }

  if (
    d.status !== "live" ||
    d.researchOnly ||
    !a.sourceUrl ||
    !d.sourceUrl ||
    /\/broker\//.test(a.sourceUrl) ||
    d.ownerOnly
  )
    return null;
  if (
    !["rent", "sale"].includes(a.transactionType) ||
    (d.transactionType !== "both" && d.transactionType !== a.transactionType)
  )
    return null;
  let targets;
  try {
    targets = JSON.parse(d.targetAreas);
  } catch {
    return null;
  }
  if (!Array.isArray(targets) || !targets.includes(a.district)) return null;
  const typeFits =
    d.propertyType === a.propertyType ||
    d.allowedTypes?.includes(a.propertyType);
  if (!typeFits) return null;
  const budget = d.budgetMaxQar > 0 ? d.budgetMaxQar : null;
  if (budget !== null && a.priceQar > budget) return null;
  const hasBeds = d.bedroomsMin != null || d.bedroomsMax != null;
  if (
    hasBeds &&
    a.bedrooms != null &&
    ((d.bedroomsMin != null && a.bedrooms < d.bedroomsMin) ||
      (d.bedroomsMax != null && a.bedrooms > d.bedroomsMax))
  )
    return null;
  if (
    d.requiredFurnishing &&
    a.furnishing &&
    a.furnishing !== "unknown" &&
    a.furnishing !== d.requiredFurnishing
  )
    return null;
  const gaps = [];
  if (!budget) gaps.push("No reliable budget ceiling in the request.");
  if (!hasBeds) gaps.push("Bedroom requirement not stated.");
  if (hasBeds && a.bedrooms == null)
    gaps.push("Confirm the available bedroom count.");
  if (d.requiredFurnishing && (!a.furnishing || a.furnishing === "unknown"))
    gaps.push("Confirm furnishing.");
  if (a.priceFrom)
    gaps.push(
      "Starting price: confirm the rate and availability of a specific unit.",
    );
  if (a.discrepancyFlag) gaps.push(a.discrepancyFlag);
  if (d.conditions) gaps.push(d.conditions);
  if (d.requesterType === "brokerage")
    gaps.push(
      "Broker enquiry, not an end customer: confirm co-broking permission.",
    );
  if (d.nearbyReview?.includes(a.district))
    gaps.push(
      "Nearby area inferred from the snapshot; confirm location with requester.",
    );
  const areaScore = d.nearbyReview?.includes(a.district) ? 20 : 40,
    priceScore =
      budget && a.priceQar > 0 && !a.priceFrom && !a.discrepancyFlag ? 30 : 0,
    typeScore = 20,
    bedroomScore = hasBeds && a.bedrooms != null ? 10 : 0;
  return {
    assetId: a.id,
    demandId: d.id,
    areaScore,
    priceScore,
    typeScore,
    bedroomScore,
    totalScore: areaScore + priceScore + typeScore + bedroomScore,
    gaps,
    tier: gaps.length ? "review" : "stated_fit",
    questionForRequester:
      "Confirm the request is still open and that the advertised terms apply.",
  };
}
