export interface DistrictCoord {
  name: string;
  nameAr: string;
  lat: number;
  lng: number;
  cluster: "north_luxury" | "central_doha" | "south_corridor" | "west_doha";
}

export const QATAR_DISTRICTS: DistrictCoord[] = [
  // GeoNames Qatar gazetteer (CC BY 4.0); representative district coordinates, not property locations.
  { name: "Al Mamoura", nameAr: "المعمورة", lat: 25.24147, lng: 51.50864, cluster: "south_corridor" }, // GeoNames 12242649
  { name: "Al Gharrafa", nameAr: "الغرافة", lat: 25.3313, lng: 51.44404, cluster: "west_doha" }, // GeoNames 442549
  { name: "Abu Hamour", nameAr: "أبو هامور", lat: 25.24275, lng: 51.49599, cluster: "south_corridor" }, // GeoNames 290052
  { name: "New Doha", nameAr: "الدوحة الجديدة", lat: 25.27707, lng: 51.53286, cluster: "central_doha" }, // GeoNames 411758
  { name: "Fereej Kulaib", nameAr: "فريج كليب", lat: 25.31313, lng: 51.4929, cluster: "west_doha" }, // GeoNames 12219798
  { name: "Umm Ghuwailina", nameAr: "أم غويلينة", lat: 25.27636, lng: 51.54805, cluster: "central_doha" }, // GeoNames 411795
  { name: "Old Salata", nameAr: "السلطة القديمة", lat: 25.28806, lng: 51.54667, cluster: "central_doha" }, // GeoNames 411782
  { name: "The Pearl", nameAr: "اللؤلؤة", lat: 25.3712, lng: 51.5515, cluster: "north_luxury" },
  { name: "Lusail", nameAr: "لوسيل", lat: 25.4195, lng: 51.5198, cluster: "north_luxury" },
  { name: "West Bay", nameAr: "الخليج الغربي", lat: 25.3261, lng: 51.531, cluster: "north_luxury" },
  { name: "Al Dafna", nameAr: "الدفنة", lat: 25.3275, lng: 51.522, cluster: "north_luxury" },
  { name: "Msheireb", nameAr: "مشيرب", lat: 25.2867, lng: 51.5276, cluster: "central_doha" },
  { name: "Fereej Bin Mahmoud", nameAr: "فريج بن محمود", lat: 25.2845, lng: 51.5112, cluster: "central_doha" },
  { name: "Al Sadd", nameAr: "السد", lat: 25.286, lng: 51.4995, cluster: "central_doha" },
  { name: "Al Nasr", nameAr: "النصر", lat: 25.2768, lng: 51.5038, cluster: "central_doha" },
  { name: "Al Mansoura", nameAr: "المنصورة", lat: 25.2695, lng: 51.5315, cluster: "central_doha" },
  { name: "Al Muntazah", nameAr: "المنتزه", lat: 25.2692, lng: 51.5182, cluster: "central_doha" },
  { name: "Najma", nameAr: "النجمة", lat: 25.2665, lng: 51.539, cluster: "central_doha" },
  { name: "Old Al Ghanim", nameAr: "الغانم القديم", lat: 25.281, lng: 51.5382, cluster: "central_doha" },
  { name: "New Salata", nameAr: "السلطة الجديدة", lat: 25.2612, lng: 51.5145, cluster: "central_doha" },
  { name: "Old Airport", nameAr: "المطار القديم", lat: 25.2528, lng: 51.5522, cluster: "south_corridor" },
  { name: "Al Hilal", nameAr: "الهلال", lat: 25.2545, lng: 51.5335, cluster: "south_corridor" },
  { name: "Al Thumama", nameAr: "الثمامة", lat: 25.2355, lng: 51.5458, cluster: "south_corridor" },
  { name: "Al Wakra", nameAr: "الوكرة", lat: 25.1715, lng: 51.6034, cluster: "south_corridor" },
  { name: "Al Wukair", nameAr: "الوكير", lat: 25.1585, lng: 51.5678, cluster: "south_corridor" },
  { name: "Madinat Khalifa", nameAr: "مدينة خليفة", lat: 25.3175, lng: 51.4748, cluster: "west_doha" },
  { name: "Muaither", nameAr: "معيذر", lat: 25.2682, lng: 51.4185, cluster: "west_doha" },
  { name: "Doha", nameAr: "الدوحة", lat: 25.2854, lng: 51.531, cluster: "central_doha" },
];

export function resolveDistrictCoord(raw: string): DistrictCoord {
  const low = (raw || "").toLowerCase();
  const aliases: Record<string, string> = {
    pearl: "The Pearl",
    "porto arabia": "The Pearl",
    لؤلؤ: "The Pearl",
    lusail: "Lusail",
    "fox hills": "Lusail",
    لوسيل: "Lusail",
    الوسيل: "Lusail",
    "west bay": "West Bay",
    "الخليج الغربي": "West Bay",
    dafna: "Al Dafna",
    الدفن: "Al Dafna",
    msheireb: "Msheireb",
    مشيرب: "Msheireb",
    "bin mahmoud": "Fereej Bin Mahmoud",
    "بن محمود": "Fereej Bin Mahmoud",
    sadd: "Al Sadd",
    السد: "Al Sadd",
    nasr: "Al Nasr",
    النصر: "Al Nasr",
    mansoura: "Al Mansoura",
    mansora: "Al Mansoura",
    المنصور: "Al Mansoura",
    muntazah: "Al Muntazah",
    المنتزه: "Al Muntazah",
    najma: "Najma",
    نجمة: "Najma",
    ghanim: "Old Al Ghanim",
    salata: "New Salata",
    airport: "Old Airport",
    مطار: "Old Airport",
    hilal: "Al Hilal",
    هلال: "Al Hilal",
    thumama: "Al Thumama",
    ثمام: "Al Thumama",
    wukair: "Al Wukair",
    wakair: "Al Wukair",
    الوكير: "Al Wukair",
    wakra: "Al Wakra",
    wakrah: "Al Wakra",
    الوكر: "Al Wakra",
    khalifa: "Madinat Khalifa",
    خليفة: "Madinat Khalifa",
    muaither: "Muaither",
    معيذر: "Muaither",
  };
  for (const [k, target] of Object.entries(aliases)) {
    if (low.includes(k)) {
      const found = QATAR_DISTRICTS.find((d) => d.name === target);
      if (found) return found;
    }
  }
  return QATAR_DISTRICTS.find((d) => d.name === "Doha")!;
}

// Qatar Ministry of Justice Weekly Real Estate Bulletin (Nov 2025 – Oct 2026: 1,539 registered flat sales)
export const MOJ_SALES_BENCHMARK = [
  {
    zone: "The Pearl",
    zoneAr: "اللؤلؤة",
    flatsSold: 441,
    medianPriceQar: 1881674,
    medianSizeSqm: 150,
    medianPerSqm: 13604,
    ibharPriceQar: 1600000,
    ibharPerSqm: 10884,
    ibharSizeSqm: 147,
    deltaPct: -20.0,
    note: "Ibhar Porto Arabia Tower 10 (147 m² @ QAR 1.6M) sits 20% below registered Pearl median per m².",
    noteAr: "وحدة إبهار في بورتو أرابيا برج 10 (147 م² بسعر 1.6 مليون) أقل بـ 20% من متوسط سعر المتر المسجل.",
  },
  {
    zone: "Al Wukair",
    zoneAr: "الوكير",
    flatsSold: 249,
    medianPriceQar: 925000,
    medianSizeSqm: 113,
    medianPerSqm: 7849,
    ibharPriceQar: 800000,
    ibharPerSqm: 7080,
    ibharSizeSqm: 113,
    deltaPct: -13.5,
    note: "Ibhar Al Wukair 2BR matches the exact 113 m² median size at 13.5% below the QAR 925K registered median.",
    noteAr: "شقة إبهار في الوكير تطابق تماماً متوسط المساحة (113 م²) بسعر أقل بـ 13.5% من المتوسط المسجل (925 ألف).",
  },
  {
    zone: "Lusail: Al Kharayej",
    zoneAr: "لوسيل: الخرايج",
    flatsSold: 178,
    medianPriceQar: 1582515,
    medianSizeSqm: 110,
    medianPerSqm: 14262,
    ibharPriceQar: null,
    ibharPerSqm: null,
    ibharSizeSqm: null,
    deltaPct: null,
    note: "Highest median price per m² in Qatar (QAR 14,262/m²).",
    noteAr: "أعلى متوسط سعر للمتر المربع في قطر (14,262 ر.ق/م²).",
  },
  {
    zone: "Lusail: Ghar Thuaileb",
    zoneAr: "لوسيل: جبل ثعيلب",
    flatsSold: 58,
    medianPriceQar: 1485000,
    medianSizeSqm: 108,
    medianPerSqm: 13628,
    ibharPriceQar: null,
    ibharPerSqm: null,
    ibharSizeSqm: null,
    deltaPct: null,
    note: "Prime residential Lusail district.",
    noteAr: "منطقة سكنية رئيسية في لوسيل.",
  },
  {
    zone: "Lusail: Other Districts",
    zoneAr: "لوسيل: مناطق أخرى",
    flatsSold: 485,
    medianPriceQar: 1075000,
    medianSizeSqm: 96,
    medianPerSqm: 11521,
    ibharPriceQar: null,
    ibharPerSqm: null,
    ibharSizeSqm: null,
    deltaPct: null,
    note: "Highest transaction volume in Qatar (485 registered sales in 12 months).",
    noteAr: "أعلى حجم صفقات مسجلة في قطر (485 صفقة خلال 12 شهراً).",
  },
];

// SimilarWeb Nov 2026 Verified Qatar Portal Traffic Benchmark
export const SIMILARWEB_BENCHMARK = [
  {
    domain: "propertyfinder.qa",
    label: "Property Finder QA",
    nov2026Visits: 227342,
    qatarSharePct: 81.6,
    ibharListings: 41,
    trend: [
      { month: "Jun", visits: 211400 },
      { month: "Jul", visits: 198900 },
      { month: "Aug", visits: 205200 },
      { month: "Sep", visits: 218600 },
      { month: "Oct", visits: 221900 },
      { month: "Nov", visits: 227342 },
    ],
  },
  {
    domain: "saakin.qa",
    label: "Saakin QA",
    nov2026Visits: 12274,
    qatarSharePct: 34.3,
    ibharListings: 29,
    trend: [
      { month: "Jun", visits: 10800 },
      { month: "Jul", visits: 11200 },
      { month: "Aug", visits: 11900 },
      { month: "Sep", visits: 11600 },
      { month: "Oct", visits: 12050 },
      { month: "Nov", visits: 12274 },
    ],
  },
  {
    domain: "ibharenterprises.com",
    label: "Ibhar Corporate Site",
    nov2026Visits: 0,
    qatarSharePct: 0,
    ibharListings: 0,
    trend: [
      { month: "Jun", visits: 0 },
      { month: "Jul", visits: 0 },
      { month: "Aug", visits: 0 },
      { month: "Sep", visits: 0 },
      { month: "Oct", visits: 0 },
      { month: "Nov", visits: 0 },
    ],
  },
  {
    domain: "ibharrealestate.qa",
    label: "Ibhar Real Estate QA",
    nov2026Visits: 0,
    qatarSharePct: 0,
    ibharListings: 0,
    trend: [
      { month: "Jun", visits: 0 },
      { month: "Jul", visits: 0 },
      { month: "Aug", visits: 0 },
      { month: "Sep", visits: 0 },
      { month: "Oct", visits: 0 },
      { month: "Nov", visits: 0 },
    ],
  },
];

export const IBHAR_DISCREPANCIES = [
  {
    id: "disc-1",
    assetTitle: "Porto Arabia Tower 10 — 1BR Sale (147 m²)",
    ref: "APK1R4H99YWMYN3GD9HDVPF870",
    severity: "high" as const,
    summary: "3 conflicting prices on one Saakin page + furnishing & parking clash",
    summaryAr: "3 أسعار متضاربة في نفس صفحة الإعلان + تعارض التأثيث والمواقف",
    leftLabel: "Saakin Header",
    leftValue: "QAR 1,600,000 · Unfurnished · Parking: 0",
    rightLabel: "Saakin Body",
    rightValue: "Asking QAR 1,700,000 / Final QAR 1,500,000 · Fully furnished · Missing UDC & Qatar Cool fees",
    fix: "Lock one net closing price, confirm parking bay + furnishing, and publish quarterly UDC/QC fee.",
    sourceUrl: "https://www.saakin.qa/property/apartment-for-sale-doha-the-pearl-porto-arabia-tower-10-145792",
  },
  {
    id: "disc-2",
    assetTitle: "Al Thumama — 4BR + Maid Compound Villa (400 m²)",
    ref: "01K35VEPSES2Y8RQX72TDA2CFB",
    severity: "high" as const,
    summary: "Cross-portal QAR 1,000/mo rent discrepancy + bedroom count mismatch",
    summaryAr: "فارق إيجار 1,000 ر.ق شهرياً بين المنصات + تعارض عدد الغرف",
    leftLabel: "Property Finder",
    leftValue: "QAR 10,000 / month · 4 Bedrooms · 3 Baths",
    rightLabel: "Saakin QA",
    rightValue: "QAR 11,000 / month · Header says 5 Bedrooms / 4 Baths / Parking 0 vs Title '4 bhk'",
    fix: "Align both portals to QAR 10,000/mo (or 1-month-free = QAR 9,230 eff.) to close live 9K villa leads.",
    sourceUrl: "https://www.saakin.qa/property/villa-for-rent-doha-al-thumama-115057",
  },
  {
    id: "disc-3",
    assetTitle: "Bin Mahmoud, New Salata & Al Mansoura Rentals (6+ listings)",
    ref: "ibharrealestate-9496824 / #159413 / #159408",
    severity: "medium" as const,
    summary: "Saakin geo-pin defaults to The Pearl HQ + 'Unfurnished' header on furnished flat",
    summaryAr: "تثبيت الموقع خطأ على اللؤلؤة (مقر الشركة) + وسم غير مفروش لشقة مفروشة",
    leftLabel: "Saakin Map & Header",
    leftValue: "Pinned to 'The Pearl Porto Arabia West Porto Drive' · #114496 says Unfurnished",
    rightLabel: "Listing Title & Body",
    rightValue: "Bin Mahmoud / New Salata · 'Fully Furnished Apartment 2 Bedroom'",
    fix: "Correct district geo-pin on Saakin XML feed so central Doha renters actually see these units.",
    sourceUrl: "https://www.saakin.qa/property/apartment-for-rent-doha-fereej-bin-mahmoud-fereej-bin-mahmoud-north-114496",
  },
];
