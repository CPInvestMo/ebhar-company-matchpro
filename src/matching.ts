import { resolveDistrictCoord } from "./marketData";

export interface MatchableAsset {
  id: number;
  externalRef: string;
  title: string;
  sourceType: "ibhar_verified" | "user_uploaded";
  portal: string;
  transactionType: "sale" | "rent";
  propertyType: "apartment" | "villa" | "studio" | "office" | "shop" | "building";
  district: string;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  priceQar: number;
  furnishing: "furnished" | "unfurnished" | "semi_furnished";
  sourceUrl: string | null;
  discrepancyFlag: string | null;
  secondaryPriceNote: string | null;
}

export interface MatchableDemand {
  id: number;
  leadCode: string;
  platform: string;
  sourceGroup: string;
  postedDate: string;
  requesterType: "direct_tenant" | "direct_buyer" | "direct_relocator" | "brokerage";
  transactionType: "sale" | "rent" | "both";
  propertyType: "apartment" | "villa" | "studio" | "office" | "any";
  district: string;
  targetAreas: string; // JSON string array
  bedroomsMin: number | null;
  bedroomsMax: number | null;
  budgetMaxQar: number | null;
  budgetNote: string | null;
  furnishingPref: string | null;
  conditions: string | null;
  originalExcerpt: string;
  sourceUrl: string | null;
  status: "live" | "disqualified" | "historical";
  disqualificationReason: string | null;
}

export interface MatchScoreBreakdown {
  areaScore: number; // max 40
  priceScore: number; // max 30
  typeScore: number; // max 20
  bedroomScore: number; // max 10
  totalScore: number; // 0..100
  tier: "hot" | "strong" | "partial" | "low" | "disqualified" | "historical";
  priceGapQar: number | null;
  reasons: string[];
  gaps: string[];
  questionForRequester: string;
  questionForAgent: string;
}

export interface AssetDemandMatch {
  assetId: number;
  demandId: number;
  demand: MatchableDemand;
  breakdown: MatchScoreBreakdown;
}

function parseTargetAreas(demand: MatchableDemand): string[] {
  try {
    const arr = JSON.parse(demand.targetAreas);
    if (Array.isArray(arr) && arr.length > 0) return arr.map(String);
  } catch {
    // ignore malformed json
  }
  return [demand.district];
}

export function scoreAssetAgainstDemand(
  asset: MatchableAsset,
  demand: MatchableDemand
): MatchScoreBreakdown | null {
  // Hard transaction gate
  if (demand.transactionType !== "both" && demand.transactionType !== asset.transactionType) {
    return null;
  }

  // Commercial vs residential hard separation
  const isCommercialAsset = ["office", "shop", "building"].includes(asset.propertyType);
  const isCommercialDemand = demand.propertyType === "office";
  if (isCommercialAsset && !isCommercialDemand && demand.propertyType !== "any") {
    return null;
  }
  if (!isCommercialAsset && isCommercialDemand) {
    return null;
  }

  const reasons: string[] = [];
  const gaps: string[] = [];

  // 1. Area Score (40%)
  const assetCoord = resolveDistrictCoord(asset.district);
  const demandAreas = parseTargetAreas(demand).map((a) => resolveDistrictCoord(a));
  let areaScore = 0;
  if (demandAreas.some((d) => d.name === assetCoord.name)) {
    areaScore = 40;
    reasons.push(`Exact district match (${assetCoord.name})`);
  } else if (demandAreas.some((d) => d.name === "Doha")) {
    areaScore = 28;
    reasons.push(`Doha-wide request fits ${assetCoord.name}`);
  } else if (demandAreas.some((d) => d.cluster === assetCoord.cluster)) {
    areaScore = 24;
    reasons.push(`Adjacent corridor match (${assetCoord.name})`);
    gaps.push(`Requester named ${demand.district}; asset is in neighboring ${assetCoord.name}`);
  } else {
    areaScore = 0;
    gaps.push(`Area mismatch: requested ${demand.district} vs. ${assetCoord.name}`);
  }

  // 2. Price / Budget Score (30%)
  let priceScore = 18;
  let priceGapQar: number | null = null;
  if (demand.budgetMaxQar && demand.budgetMaxQar > 1000) {
    priceGapQar = asset.priceQar - demand.budgetMaxQar;
    const pctOver = priceGapQar / demand.budgetMaxQar;
    if (priceGapQar <= 0) {
      priceScore = 30;
      reasons.push(
        `Within budget (QAR ${Math.abs(priceGapQar).toLocaleString()} below ceiling)`
      );
    } else if (pctOver <= 0.15) {
      priceScore = 24;
      reasons.push(`Within negotiable band (+${Math.round(pctOver * 100)}% vs. ceiling)`);
      gaps.push(
        `QAR ${priceGapQar.toLocaleString()} above stated ceiling — check 1-month-free or net flexibility`
      );
    } else if (pctOver <= 0.28) {
      priceScore = 14;
      gaps.push(
        `QAR ${priceGapQar.toLocaleString()} (+${Math.round(pctOver * 100)}%) above stated budget`
      );
    } else {
      priceScore = 0;
      gaps.push(`Significantly above budget (+${Math.round(pctOver * 100)}%)`);
    }
  } else {
    priceScore = 18;
    gaps.push(`Budget unstated or placeholder (${demand.budgetNote || "confirm before viewing"})`);
  }

  // 3. Property Type Score (20%)
  let typeScore = 0;
  if (demand.propertyType === asset.propertyType) {
    typeScore = 20;
    reasons.push(`Exact property type (${asset.propertyType})`);
  } else if (demand.propertyType === "any") {
    typeScore = 16;
    reasons.push(`Open property type fits ${asset.propertyType}`);
  } else if (
    (demand.propertyType === "apartment" && asset.propertyType === "studio") ||
    (demand.propertyType === "studio" && asset.propertyType === "apartment" && asset.bedrooms <= 1)
  ) {
    typeScore = 14;
    reasons.push("Compatible compact unit type (1BR / Studio)");
  } else {
    typeScore = 0;
    gaps.push(`Type mismatch: requested ${demand.propertyType} vs. ${asset.propertyType}`);
  }

  // 4. Bedrooms Score (10%)
  let bedroomScore = 6;
  if (demand.bedroomsMin !== null || demand.bedroomsMax !== null) {
    const min = demand.bedroomsMin ?? demand.bedroomsMax ?? 0;
    const max = demand.bedroomsMax ?? demand.bedroomsMin ?? 10;
    if (asset.bedrooms >= min && asset.bedrooms <= max) {
      bedroomScore = 10;
      reasons.push(`Exact bedroom match (${asset.bedrooms} BR)`);
    } else if (Math.abs(asset.bedrooms - min) === 1 || Math.abs(asset.bedrooms - max) === 1) {
      bedroomScore = 5;
      gaps.push(`Bedroom count is ${asset.bedrooms} BR vs. requested ${min}${max !== min ? `–${max}` : ""} BR`);
    } else {
      bedroomScore = 0;
      gaps.push(`Bedroom mismatch (${asset.bedrooms} BR vs. ${min} BR)`);
    }
  }

  // Furnishing condition check (informational gap, doesn't break scoring weights)
  if (
    demand.furnishingPref &&
    demand.furnishingPref.toLowerCase().includes("furnished") &&
    !demand.furnishingPref.toLowerCase().includes("unfurnished") &&
    asset.furnishing === "unfurnished"
  ) {
    gaps.push("Requester wants furnished; listing is advertised unfurnished");
  }

  if (asset.discrepancyFlag) {
    gaps.push(`Listing audit flag: ${asset.discrepancyFlag}`);
  }

  const totalScore = Math.min(100, areaScore + priceScore + typeScore + bedroomScore);

  let tier: MatchScoreBreakdown["tier"] = "low";
  if (demand.status === "disqualified") {
    tier = "disqualified";
  } else if (demand.status === "historical") {
    tier = "historical";
  } else if (totalScore >= 80) {
    tier = "hot";
  } else if (totalScore >= 65) {
    tier = "strong";
  } else if (totalScore >= 45) {
    tier = "partial";
  }

  // Pre-viewing qualification questions
  const questionForRequester =
    demand.requesterType === "brokerage"
      ? `Do you have a qualified end-buyer/tenant ready to view ${asset.district} at QAR ${asset.priceQar.toLocaleString()}, and do you accept agency-to-agency co-broking?`
      : priceGapQar && priceGapQar > 0
      ? `Would you consider ${asset.district} (${asset.bedrooms}BR, ${asset.areaSqm || "spacious"} m²) if the net effective rate closes near QAR ${Math.max(demand.budgetMaxQar ?? 0, Math.round(asset.priceQar * 0.92)).toLocaleString()} (e.g. 1 month free)?`
      : `Confirm your exact move-in/closing timeline, payment method (cash / cheques), and maximum all-in budget for ${asset.district}?`;

  const questionForAgent = asset.discrepancyFlag
    ? `Before booking a viewing on Ref ${asset.externalRef}, resolve the portal discrepancy (${asset.discrepancyFlag}) and confirm net price, bills/UDC fees, and immediate availability.`
    : `Confirm Ref ${asset.externalRef} is still available today, whether 1-month-free or price flexibility applies, and exact Kahramaa/Qatar Cool/UDC charges.`;

  return {
    areaScore,
    priceScore,
    typeScore,
    bedroomScore,
    totalScore,
    tier,
    priceGapQar,
    reasons,
    gaps,
    questionForRequester,
    questionForAgent,
  };
}

export function matchDemandsForAsset(
  asset: MatchableAsset,
  allDemands: MatchableDemand[],
  minScore = 40
): AssetDemandMatch[] {
  const results: AssetDemandMatch[] = [];
  for (const demand of allDemands) {
    const breakdown = scoreAssetAgainstDemand(asset, demand);
    if (!breakdown) continue;
    if (breakdown.totalScore >= minScore || demand.status === "historical") {
      results.push({
        assetId: asset.id,
        demandId: demand.id,
        demand,
        breakdown,
      });
    }
  }
  return results.sort((a, b) => {
    // Live matches before historical/disqualified
    const rank = (s: string) => (s === "live" ? 0 : s === "historical" ? 1 : 2);
    if (rank(a.demand.status) !== rank(b.demand.status)) {
      return rank(a.demand.status) - rank(b.demand.status);
    }
    return b.breakdown.totalScore - a.breakdown.totalScore;
  });
}
