import { resolveDistrictCoord } from "./marketData";
import { matchDemandsForAsset, scoreAssetAgainstDemand } from "./matching";
import { describe, expect, it } from "vitest";

describe("Qatar district normalization & 40/30/20/10 matching engine", () => {
  it("normalizes Arabic and English Qatar district names accurately", () => {
    expect(resolveDistrictCoord("اللؤلؤة بورتو أرابيا").name).toBe("The Pearl");
    expect(resolveDistrictCoord("الثمامة").name).toBe("Al Thumama");
    expect(resolveDistrictCoord("Lusail Marina").name).toBe("Lusail");
    expect(resolveDistrictCoord("الوكير").name).toBe("Al Wukair");
  });

  it("scores Ibhar Al Thumama 4BR villa strongly against Reddit 9K compound villa lead", () => {
    const res = scoreAssetAgainstDemand(
      {
        id: 1,
        externalRef: "01K35VEPSES2Y8RQX72TDA2CFB",
        title: "Al Thumama 4BR Compound Villa",
        sourceType: "ibhar_verified",
        portal: "Property Finder / Saakin",
        transactionType: "rent",
        propertyType: "villa",
        district: "Al Thumama",
        bedrooms: 4,
        bathrooms: 4,
        areaSqm: 400,
        priceQar: 10000,
        furnishing: "unfurnished",
        sourceUrl: "https://www.saakin.qa/property/villa-for-rent-doha-al-thumama-115057",
        discrepancyFlag: null,
        secondaryPriceNote: null,
      },
      {
        id: 1,
        leadCode: "MP-QA-01",
        platform: "Reddit",
        sourceGroup: "r/qatar",
        postedDate: "6 Dec 2026",
        requesterType: "direct_tenant",
        transactionType: "rent",
        propertyType: "villa",
        district: "Doha",
        targetAreas: JSON.stringify(["Doha", "Al Thumama"]),
        bedroomsMin: 3,
        bedroomsMax: 4,
        budgetMaxQar: 9000,
        budgetNote: "≤ QAR 9,000/mo",
        furnishingPref: "Unfurnished",
        conditions: "Compound villa, 3-4BR + maid",
        originalExcerpt: "Looking for 3-4BR + maid compound villa max 9k",
        sourceUrl: "https://www.reddit.com/r/qatar/comments/1ye4dlt/villa_for_rent/",
        status: "live",
        disqualificationReason: null,
      }
    );

    expect(res).not.toBeNull();
    expect(res!.areaScore).toBe(40);
    expect(res!.priceScore).toBe(24); // +11.1% negotiable band
    expect(res!.typeScore).toBe(20);
    expect(res!.bedroomScore).toBe(10);
    expect(res!.totalScore).toBe(94);
    expect(res!.tier).toBe("hot");
  });

  it("enforces transaction gate and flags 'No Brokers' posts as disqualified", () => {
    const saleAsset = {
      id: 2,
      externalRef: "APK1R4H99YWMYN3GD9HDVPF870",
      title: "Porto Arabia Tower 10 1BR Sale",
      sourceType: "ibhar_verified" as const,
      portal: "Saakin",
      transactionType: "sale" as const,
      propertyType: "apartment" as const,
      district: "The Pearl",
      bedrooms: 1,
      bathrooms: 2,
      areaSqm: 147,
      priceQar: 1600000,
      furnishing: "furnished" as const,
      sourceUrl: "https://www.saakin.qa/property/apartment-for-sale-doha-the-pearl-porto-arabia-tower-10-145792",
      discrepancyFlag: null,
      secondaryPriceNote: null,
    };

    const rentLead = {
      id: 2,
      leadCode: "MP-QA-05",
      platform: "Facebook",
      sourceGroup: "Qatar Flats",
      postedDate: "7 Dec 2026",
      requesterType: "direct_tenant" as const,
      transactionType: "rent" as const,
      propertyType: "apartment" as const,
      district: "The Pearl",
      targetAreas: JSON.stringify(["The Pearl"]),
      bedroomsMin: 1,
      bedroomsMax: 1,
      budgetMaxQar: 7000,
      budgetNote: "7k",
      furnishingPref: "Furnished",
      conditions: null,
      originalExcerpt: "Renting 1BR",
      sourceUrl: null,
      status: "live" as const,
      disqualificationReason: null,
    };

    const disqualifiedSaleLead = {
      ...rentLead,
      id: 3,
      leadCode: "MP-QA-10",
      transactionType: "sale" as const,
      budgetMaxQar: null,
      status: "disqualified" as const,
      disqualificationReason: "No Brokers",
    };

    expect(scoreAssetAgainstDemand(saleAsset, rentLead)).toBeNull();
    const matches = matchDemandsForAsset(saleAsset, [rentLead, disqualifiedSaleLead]);
    expect(matches).toHaveLength(1);
    expect(matches[0].breakdown.tier).toBe("disqualified");
  });
});
