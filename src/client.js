import { marketQuote } from "./market-summary";
import { drawRadar, stopRadar, requestedZones } from "./radar";
import { MOJ_SALES_BENCHMARK, SIMILARWEB_BENCHMARK } from "./marketData";
import { workbookView, monitorView, startMonitor } from "./workbook-view";
import Papa from "papaparse";
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  dlg = $("#details"),
  company = document.body.dataset.company,
  isI = company === "ibhar",
  api = "/api/" + company;
let demandPlatform = "",
  demandTx = "";
let supplyArea = "",
  mapArea = "",
  mapLayer = "all",
  radarMetric = "counts",
  valID = 0;
let ar = localStorage.getItem("mp-language") === "ar",
  data,
  tab = "overview",
  filter = "all",
  query = "";
const t = (en, arab) => (ar ? arab : en),
  e = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  num = (n) => Number(n).toLocaleString(ar ? "ar-QA" : "en-US"),
  brand = () =>
    isI
      ? t("Ibhar Enterprises", "إبهار للمشاريع")
      : t("Retaj Real Estate", "ريتاج العقارية");
const paths = {
  overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  assets:
    "M3 21h18 M5 20V7l9-4v17 M14 9h5v11 M8 9v1m3-2v1m-3 3v1m3-2v1m-3 3v1m3-2v1",
  demand:
    "M4 20c0-4 3-6 7-6s7 2 7 6 M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4q5 0 4 5 M18 14q4 1 4 5",
  matches: "m3 16 6-6 4 4 8-9 M15 5h6v6",
  upload: "M4 15v5h16v-5 M12 16V3 m-5 5 5-5 5 5",
  download: "M4 15v5h16v-5 M12 3v12 m-5-5 5 5 5-5",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2q9 10 0 20-9-10 0-20",
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0 M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  calendar: "M3 6h18v15H3z M7 3v5m10-5v5 M3 11h18",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  layers: "m3 7 9-5 9 5-9 5z M3 12l9 5 9-5 M3 17l9 5 9-5",
  chart: "M3 3v18h18 M7 17v-6m5 6V7m5 10v-8",
  brief: "M3 7h18v14H3z M8 7V4h8v3 M3 12q9 4 18 0",
  expand: "m8 4 4 4 4-4m-8 16 4-4 4 4",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M15 15l6 6",
  workbook: "M3 3h18v18H3z M3 9h18 M9 3v18",
  monitor: "M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20h4",
  menu: "M3 6h18M3 12h18M3 18h18",
};
function ic(k) {
  return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
}
const names = () => ({
  overview: t("Command Center", "مركز القيادة"),
  assets: t("Supply", "العقارات المعروضة"),
  demand: t("Live Demand", "الطلبات الحية"),
  mine: t("My Assets & Auto-Match", "عقاراتي والمطابقة التلقائية"),
  map: t("Qatar Google Map", "خريطة جوجل لقطر"),
  intel: t("Market Intelligence", "تحليل السوق"),
  valuation: t("Valuation", "التقييم العقاري"),
  workbook: t("Workbook snapshot", "لقطة المصنف"),
  monitor: t("Source monitor", "متابعة المصادر"),
  matches: t("Match explorer", "مستكشف المطابقات"),
});
const tags = {
  live: ["Active", "نشط"],
  review: ["Source review", "قيد التحقق"],
  historical: ["Historical", "تاريخي"],
  disqualified: ["Disqualified", "مستبعد"],
  rent: ["Rent", "إيجار"],
  sale: ["Sale", "بيع"],
  villa: ["Villa", "فيلا"],
  apartment: ["Apartment", "شقة"],
  office: ["Office", "مكتب"],
  any: ["Any type", "أي نوع"],
  studio: ["Studio", "استوديو"],
  both: ["Sale or rent", "بيع أو إيجار"],
  shop: ["Shop", "متجر"],
  building: ["Building", "مبنى"],
};
const tag = (x) => (tags[x] ? t(...tags[x]) : e(x)),
  district = (x) =>
    e(ar ? data.districts.find((d) => d.name === x)?.nameAr || x : x),
  title = (a) => e((ar && a.titleAr) || a.title),
  active = () => data.demands.filter((d) => d.status === "live");
const btn = (id, icon, txt, cls = "") =>
  `<button class="btn ${cls}" data-action="${id}">${ic(icon)}${txt}</button>`;
function render() {
  stopRadar();
  document.documentElement.lang = ar ? "ar" : "en";
  document.documentElement.dir = ar ? "rtl" : "ltr";
  const n = names();
  const order = [
    "overview",
    "assets",
    "demand",
    "mine",
    "map",
    "intel",
    "valuation",
  ];
  const selected =
    { matches: "overview", workbook: "intel", monitor: "intel" }[tab] || tab;
  app.innerHTML = `<header class="command-head"><div class="command-head-inner"><div class="brand-lockup"><div class="brand-marks"><a href="/${company}" class="agency-emblem"><img src="/static/${company}-logo.png" alt="${brand()}"></a><span aria-hidden="true">×</span><img class="partner-mark" src="/static/matchpro-logo.webp" alt="MatchPro"></div><div><strong>${brand()}</strong><small>${t("Qatar property intelligence · Supported by MatchPro", "متابعة سوق العقارات في قطر · بدعم من MatchPro")}</small></div></div><div class="actions"><button class="btn" data-tab="monitor" aria-label="${t("Notifications", "الإشعارات")}">${ic("monitor")}</button>${btn("import", "upload", t("Upload listings", "رفع العقارات"))}${btn("lang", "globe", ar ? "English" : "العربية")}${document.body.dataset.mode === "preview" ? `<select id="company" aria-label="${t("Company", "الشركة")}"><option value="ibhar" ${isI ? "selected" : ""}>${t("Ibhar Enterprises", "إبهار للمشاريع")}</option><option value="retaj" ${isI ? "" : "selected"}>${t("Retaj Real Estate", "ريتاج العقارية")}</option></select>` : ""}</div></div></header><nav class="command-tabs" aria-label="${t("Workspace sections", "أقسام مساحة العمل")}"><div>${order.map((k) => `<button data-tab="${k}" ${selected === k ? 'aria-current="page"' : ""} class="${selected === k ? "sel" : ""}">${ic({ mine: "brief", map: "pin", intel: "chart", valuation: "layers" }[k] || k)}${n[k]}${k === "assets" || k === "demand" ? `<em>${num(k === "assets" ? data.assets.length : data.demands.length)}</em>` : ""}</button>`).join("")}</div></nav><main class="command-main"><section class="page" data-view="${tab}">${metrics()}<div id="body"></div></section></main>`;
  body();
}
function body() {
  if (
    tab === "map" ||
    tab === "intel" ||
    tab === "valuation" ||
    tab === "mine"
  ) {
    extraSection();
    return;
  }

  if (tab === "workbook") return workbookView();
  if (tab === "monitor") return monitorView();
  const n = names();
  $("#body").innerHTML =
    tab === "overview"
      ? overview()
      : `<div class="sectionhead"><div><small class="eyebrow">${t("WORKSPACE INTELLIGENCE", "بيانات مساحة العمل")}</small><h1>${n[tab]}</h1><p>${tab === "assets" ? t("Company inventory and original listing sources.", "مخزون الشركة ومصادر الإعلانات الأصلية.") : tab === "matches" ? t("Scores measure documented criteria, not likelihood of closing. Open a pair to see outstanding checks.", "مطابقات العقارات والطلبات النشطة مرتبة حسب الدرجة.") : t("Qatar property requests from the supplied market snapshot.", "طلبات عقارية في قطر من لقطة بيانات السوق.")}</p></div>${tab === "assets" ? btn("import", "upload", t("Import listings", "استيراد العقارات"), "primary") : tab === "matches" ? btn("export", "download", t("Export CSV", "تصدير CSV"), "primary") : ""}</div><section class="panel"><div class="filters"><label>${ic("search")}<input id="search" value="${e(query)}" placeholder="${t("Search records…", "البحث في السجلات…")}"></label><select id="filter" aria-label="${t("Filter records", "تصفية السجلات")}">${(tab === "demand" ? ["all", "live", "review", "historical", "disqualified"] : ["all", "rent", "sale"]).map((s) => `<option value="${s}" ${s === filter ? "selected" : ""}>${s === "all" ? t("All records", "كل السجلات") : tag(s)}</option>`)}</select></div>${
          tab === "assets"
            ? `<label class="district-picker">${t("District", "المنطقة")} <select id="supplyArea"><option value="">${t("All Qatar districts", "كل مناطق قطر")}</option>${zones()
                .map(
                  (z) =>
                    `<option value="${e(z)}" ${supplyArea === z ? "selected" : ""}>${district(z)}</option>`,
                )
                .join("")}</select></label>`
            : ""
        }<div id="rows"></div></section>`;
  if (tab === "demand")
    $(".filters").insertAdjacentHTML(
      "beforeend",
      `<select id="demandPlatform" aria-label="Platform"><option value="">${t("All platforms", "كل المنصات")}</option>${[...new Set(data.demands.map((x) => x.platform))].map((v) => `<option>${e(v)}</option>`).join("")}</select><select id="demandTx" aria-label="Transaction"><option value="">${t("All transactions", "كل المعاملات")}</option>${["sale", "rent"].map((v) => `<option value="${v}">${tag(v)}</option>`).join("")}</select>`,
    );
  if (tab !== "overview") rows();
  if (tab === "matches" || tab === "demand")
    $(".sectionhead").insertAdjacentHTML(
      "beforeend",
      btn(
        "xlsx-" + tab,
        "download",
        t("Download Excel", "تحميل إكسل"),
        "primary",
      ),
    );
}
function metrics() {
  const live = active(),
    sizes = [
      data.assets.length,
      live.length,
      data.matches.length,
      data.assets.filter((a) => a.sourceType === "user_uploaded").length,
    ],
    ns = [
      t("Portfolio listings", "عقارات المحفظة"),
      t("Active requests", "الطلبات النشطة"),
      t("Potential matches", "المطابقات المحتملة"),
      t("Uploaded assets", "العقارات المرفوعة"),
    ],
    desc = [
      t("Company inventory", "مخزون الشركة"),
      t("Marked active in snapshot", "نشطة في الأرشيف"),
      t("Evidence-screened pairs", "مطابقات بعد تدقيق البيانات"),
      t("Agency imports", "واردات الشركة"),
    ];
  const metricNames = [...ns, t("Listing conflicts", "تعارضات الإعلانات")];
  const metricCounts = [
    ...sizes,
    data.assets.filter((a) => a.discrepancyFlag).length,
  ];
  return `<section class="metrics command-metrics" aria-label="${t("Portfolio indicators", "مؤشرات المحفظة")}">${metricCounts.map((v, i) => `<article><div class="metriclabel"><span class="ico i${i}">${ic(["assets", "demand", "matches", "pin", "monitor"][i])}</span>${metricNames[i]}</div><strong>${num(v)}</strong><small>${desc[i] || t("Flagged source discrepancies", "بيانات متعارضة بين المصادر")}</small></article>`).join("")}</section>`;
}
function overview() {
  return `<section class="hero command-intro"><div><small>${ic("pin")} ${t("QATAR MARKET  /  DEMAND SNAPSHOT · 08 DEC 2026", "سوق قطر  /  لقطة الطلب · ٨ ديسمبر ٢٠٢٦")}</small><h1>${t("Compare every listing with the demand behind it", "قارن كل عقار بالطلب المناسب له")}</h1><p>${t("Compare a listing with the original request and see what needs checking before a viewing.", "قارن العقار بالطلب الأصلي وراجع النقاط التي تحتاج تأكيدًا قبل المعاينة.")}</p><div class="command-actions">${btn("import", "upload", t("Upload listings", "رفع العقارات"))}${btn("xlsx-matches", "download", t("Export matches · Excel", "تصدير المطابقات · إكسل"))}</div></div></section><section class="match-section"><div class="rankhead"><div><small class="eyebrow">${t("PRE-VIEWING REVIEW", "مراجعة قبل المعاينة")}</small><h2>${t("Top listing-to-demand matches", "أبرز مطابقات العقارات والطلبات")}</h2><p>${t("Evidence coverage: area 40 · price 30 · type 20 · bedrooms 10", "تغطية الأدلة: المنطقة ٤٠ · السعر ٣٠ · النوع ٢٠ · الغرف ١٠")}</p></div><button data-tab="matches" class="link">${t("All matches", "كل المطابقات")} ${ic("arrow")}</button></div>${matchCards(data.matches.slice(0, 4))}</section><div class="charts"><section class="panel"><div class="panelhead"><h2>${t("Listings by district", "العقارات حسب المنطقة")}</h2></div>${bars()}</section><section class="panel"><div class="panelhead"><h2>${t("Demand sources", "مصادر الطلب")}</h2></div>${donut(active())}</section></div>`;
}
function bars() {
  let c = {};
  data.assets.forEach((x) => (c[x.district] = (c[x.district] || 0) + 1));
  let arr = Object.entries(c)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  return arr.length
    ? `<div class="bars">${arr.map(([k, v], i) => `<div><span>${district(k)}</span><div class="track"><i style="width:${(100 * v) / arr[0][1]}%;opacity:${1 - i * 0.12}"></i></div><b>${num(v)}</b></div>`).join("")}</div>`
    : empty(t("No inventory yet", "لا توجد عقارات بعد"), true);
}
function donut(rows) {
  const src = ["Reddit", "MzadQatar", "Facebook"],
    colors = ["#167768", "#d1a65e", "#91b8ae"];
  let stop = 0;
  const counts = src.map((s) => rows.filter((d) => d.platform === s).length);
  return `<div class="donutwrap"><div class="donut" style="background:conic-gradient(${counts
    .map((v, i) => {
      const start = stop;
      stop += (v / rows.length) * 100;
      return colors[i] + " " + start + "% " + stop + "%";
    })
    .join(
      ",",
    )})"><div><strong>${num(rows.length)}</strong><small>${t("REQUESTS", "طلبات")}</small></div></div><div class="legend">${src.map((s, i) => `<div><i style="background:${colors[i]}"></i>${s}<b>${num(counts[i])}</b></div>`).join("")}</div></div>`;
}
function empty(text, imp = false) {
  return `<div class="empty">${ic("layers")}<p>${text}</p>${imp ? btn("import", "upload", t("Import your inventory", "استيراد مخزونك")) : ""}</div>`;
}
const A = (id) => data.assets.find((x) => x.id === id),
  D = (id) => data.demands.find((x) => x.id === id);
const table = (cols, entries) =>
  `<div class="scroll"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${entries.join("")}</tbody></table></div>`;
const assetLink = (a) => source(a.sourceUrl, t("Open listing", "فتح العقار"));
const leadLink = (d) =>
  source(
    d.sourceUrl,
    d.threadOnly
      ? t("Open request thread", "فتح نقاش الطلب")
      : t("Open demand post", "فتح منشور الطلب"),
  );
const proof = (a) =>
  a.evidenceKind === "pdf_card"
    ? t(
        `Supplied PDF · page ${a.evidencePage} · listing card`,
        `بطاقة العقار من الملف المرفق · صفحة ${num(a.evidencePage)}`,
      )
    : a.evidenceKind === "record"
      ? t(
          "Archive record • not a portal capture",
          "سجل أرشيفي • ليس لقطة للموقع",
        )
      : t("Source screenshot", "لقطة من المصدر");
const askPrice = (a) =>
  `${a.priceFrom ? t("From ", "ابتداءً من ") : ""}${num(a.priceQar)} QAR${a.transactionType === "rent" ? t(" / month", " / شهر") : ""}`;
function gallery(assets) {
  return `<div class="supply-stack">${assets
    .map((a) => {
      const ms = data.matches.filter((m) => m.assetId === a.id);
      return `<article class="supply-pair"><section><div class="listing-media"><div class="listing-badges"><b>${tag(a.transactionType)}</b><span>${e(a.portal || t("Agency inventory", "مخزون الشركة"))}</span></div>${a.imageUrl ? `<a class="capture" href="${e(a.imageUrl)}" target="_blank" rel="noopener"><img loading="lazy" src="${e(a.imageUrl)}" alt="${title(a)}"><span>${proof(a)} ↗</span></a>` : `<div class="nocap">${t("No screenshot supplied", "لا توجد لقطة مرفقة")}</div>`}</div><div class="cardtext"><h3><button class="textbtn" data-asset="${a.id}">${title(a)}</button></h3><div class="listing-price"><b>${askPrice(a)}</b><small dir="auto">${e(a.externalRef)}</small></div><div class="listing-specs"><span>${district(a.district)}</span><span>${tag(a.propertyType)}</span>${a.bedrooms == null ? "" : `<span>${num(a.bedrooms)} ${t("BR", "غرف نوم")}</span>`}${a.areaSqm ? `<span>${num(a.areaSqm)} m²</span>` : ""}</div>${a.discrepancyFlag ? `<p class="warn">${e(a.discrepancyFlag)}</p>` : ""}${assetLink(a) || t("Listing URL not supplied", "لم يُرفق رابط الإعلان")}</div></section><section class="counterpart"><small class="eyebrow">${t("MATCHING DEMAND", "الطلب المطابق")} · ${num(ms.length)}</small>${
        ms.length
          ? ms
              .map((m) => {
                const d = D(m.demandId);
                return `<div class="lead-tile"><strong>${e(d.leadCode)} · ${e(d.platform)}</strong><blockquote dir="auto">${e(d.originalExcerpt)}</blockquote><p>${t("Evidence", "الأدلة")}: ${district(a.district)} · ${tag(a.transactionType)} · ${tag(a.propertyType)} · ${t("budget", "الميزانية")}: ${d.budgetMaxQar ? num(d.budgetMaxQar) + " QAR" : t("unknown", "غير معلومة")}</p><p>${t("Check next", "التحقق التالي")}: ${e(m.gaps[0] || m.questionForRequester)}</p>${leadLink(d)}<button class="textbtn" data-match="${a.id}:${d.id}">${t("Review match", "راجع المطابقة")} · ${num(m.totalScore)}/100</button></div>`;
              })
              .join("")
          : `<p>${t("No eligible demand in the current snapshot.", "لا يوجد طلب مطابق لهذا العقار في البيانات الحالية.")}</p>`
      }</section></article>`;
    })
    .join("")}</div>`;
}
function matchCards(ms) {
  if (!ms.length)
    return empty(
      t("No matches for these criteria.", "لا توجد مطابقات لهذه المعايير."),
    );
  return `<div class="match-stack">${ms
    .map((m) => {
      const a = A(m.assetId),
        d = D(m.demandId);
      return `<article class="pair-card"><div class="pair-heading"><strong>${num(m.totalScore)} / ${num(100)} · ${t("Evidence coverage", "تغطية الأدلة")}</strong><span>${e(d.leadCode)} · ${e(d.platform)} · ${e(d.postedDate)}</span></div><div class="pair-grid"><section><small class="eyebrow">${brand()} / ${t("SUPPLY", "العرض")}</small><h3>${title(a)}</h3><b>${askPrice(a)}</b><p>${district(a.district)} · ${tag(a.propertyType)}${a.bedrooms == null ? "" : ` · ${num(a.bedrooms)} ${t("BR", "غرف نوم")}`}</p>${assetLink(a)}</section><section><small class="eyebrow">${t("SOURCE REQUEST", "الطلب الأصلي")} / ${tag(d.transactionType)}</small><blockquote dir="auto">${e(d.originalExcerpt)}</blockquote><p>${t("Budget", "الميزانية")}: ${e(d.budgetNote || t("Confirm with requester", "تحتاج تأكيدًا من صاحب الطلب"))}</p>${leadLink(d)}</section></div><div class="score-strip">${[
        [t("Area", "المنطقة"), m.areaScore, 40],
        [t("Price", "السعر"), m.priceScore, 30],
        [t("Type", "النوع"), m.typeScore, 20],
        [t("Bedrooms", "الغرف"), m.bedroomScore, 10],
      ]
        .map(([l, v, max]) => `<span>${l} <b>${num(v)}/${num(max)}</b></span>`)
        .join(
          "",
        )}</div><div class="pair-foot"><p><b>${t("Before the viewing", "قبل المعاينة")}:</b> ${e(m.gaps[0] || m.questionForRequester)}</p><button class="textbtn" data-match="${m.assetId}:${m.demandId}">${t("Review details", "تفاصيل المراجعة")} ↗</button></div></article>`;
    })
    .join("")}</div>`;
}
function matchTable(ms) {
  return ms.length
    ? table(
        [
          t("Listing", "العقار"),
          t("Request", "الطلب"),
          t("District", "المنطقة"),
          t("Evidence coverage", "تغطية الأدلة"),
        ],
        ms.map(
          (m) =>
            `<tr><td><button class="textbtn" data-match="${m.assetId}:${m.demandId}">${title(A(m.assetId))}</button><small>${tag(A(m.assetId).transactionType)} · ${assetLink(A(m.assetId))}</small></td><td>${e(D(m.demandId).leadCode)}<small>${leadLink(D(m.demandId))}</small></td><td>${district(A(m.assetId).district)}</td><td><span class="badge">${num(m.totalScore)} / ${num(100)}</span><small>${m.gaps.length ? t("Needs confirmation", "بحاجة للتأكيد") : t("Stated criteria fit", "توافق المعايير المذكورة")}</small></td></tr>`,
        ),
      )
    : empty(
        t("No matching pairs to display.", "لا توجد مطابقات لعرضها."),
        !data.assets.length,
      );
}
function rows() {
  let a = data.assets.filter(
      (x) =>
        (filter === "all" || x.transactionType === filter) &&
        (!supplyArea || x.district === supplyArea) &&
        searchable(x),
    ),
    d = data.demands.filter(
      (x) =>
        (filter === "all" || x.status === filter) &&
        (!demandPlatform || x.platform === demandPlatform) &&
        (!demandTx ||
          x.transactionType === demandTx ||
          x.transactionType === "both") &&
        searchable(x),
    );
  $("#rows").innerHTML =
    tab === "matches"
      ? matchCards(
          data.matches.filter(
            (m) =>
              (filter === "all" || A(m.assetId).transactionType === filter) &&
              searchable({ ...A(m.assetId), ...D(m.demandId) }),
          ),
        )
      : tab === "assets"
        ? a.length
          ? gallery(a)
          : empty(
              t("No listings found.", "لا توجد عقارات."),
              !data.assets.length,
            )
        : d.length
          ? `<div class="demand-stack">${d
              .map((x) => {
                const ms = data.matches.filter((m) => m.demandId === x.id);
                return `<article class="demand-record"><div class="pair-heading"><button class="textbtn" data-demand="${x.id}">${e(x.leadCode)}</button><span>${e(x.platform)} · ${e(x.postedDate)}</span></div><blockquote dir="auto">${e(x.originalExcerpt)}</blockquote><p>${district(x.district)} · ${tag(x.transactionType)} · ${tag(x.propertyType)} · ${tag(x.status)}</p><p>${e(x.budgetNote || t("Budget unconfirmed", "الميزانية غير مؤكدة"))}</p><div class="lead-tile"><small class="eyebrow">${t("AUTO-MATCHED INVENTORY", "العقارات المطابقة تلقائيًا")} (${num(ms.length)})</small>${ms.map((m) => `<p>${source(A(m.assetId).sourceUrl, title(A(m.assetId)))} · <button class="textbtn" data-match="${m.assetId}:${m.demandId}">${num(m.totalScore)}/100</button></p>`).join("") || `<p>${t("No eligible listing", "لا يوجد عقار مطابق")}</p>`}</div>${leadLink(x)}</article>`;
              })
              .join("")}</div>`
          : empty(t("No requests found.", "لا توجد طلبات."));
}
function searchable(x) {
  return Object.values(x).join(" ").toLowerCase().includes(query.toLowerCase());
}
function modal(head, html) {
  dlg.innerHTML = `<div class="dialoghead"><h2>${head}</h2><button aria-label="${t("Close", "إغلاق")}" data-action="close">×</button></div>${html}`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
const source = (url, label = t("Open original source", "فتح المصدر الأصلي")) =>
  /^https?:\/\//i.test(url || "")
    ? `<a class="source" href="${e(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`
    : "";
function download(filename, csv) {
  const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = company + "-" + filename + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
const cols = [
  "externalRef",
  "title",
  "district",
  "transactionType",
  "propertyType",
  "bedrooms",
  "priceQar",
  "sourceUrl",
];
function importForm() {
  modal(
    t("Import listings", "استيراد العقارات"),
    `<p>${t("Add up to 100 confirmed listings to", "أضف حتى ١٠٠ عقار مؤكد إلى")} <strong>${brand()}</strong>. ${t("Use one unique reference per listing. Duplicate references are rejected.", "استخدم مرجعاً فريداً لكل عقار. تُرفض المراجع المكررة.")}</p>${btn("template", "download", t("Download CSV template", "تحميل نموذج CSV"))}<details><summary>${t("Accepted values and districts", "القيم والمناطق المقبولة")}</summary><p dir="ltr">rent / sale<br>apartment / villa / office / studio / shop / building<br>${data.districts.map((x) => e(x.name)).join(", ")}</p></details><form id="importForm"><label>${t("Inventory CSV", "ملف العقارات CSV")}<input required type="file" accept=".csv,text/csv" name="file"></label><label>${t("Workspace import key", "مفتاح الاستيراد")}<input name="key" type="password" required autocomplete="off"></label><output role="status"></output><button type="submit" class="btn primary">${t("Import to workspace", "استيراد إلى مساحة العمل")}</button></form>`,
  );
}
document.addEventListener("submit", async (ev) => {
  if (ev.target.id !== "importForm") return;
  ev.preventDefault();
  const f = ev.target,
    o = f.querySelector("output"),
    submit = f.querySelector("[type=submit]");
  submit.disabled = true;
  try {
    const file = f.file.files[0];
    if (file.size > 220000)
      throw Error(t("CSV exceeds 220 KB.", "حجم الملف يتجاوز ٢٢٠ كيلوبايت."));
    const parsed = Papa.parse(await file.text(), {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
    });
    if (
      parsed.errors.length ||
      !cols.slice(0, 7).every((k) => parsed.meta.fields.includes(k))
    )
      throw Error(
        t(
          "Invalid CSV. Use the provided template.",
          "ملف غير صالح. استخدم النموذج المرفق.",
        ),
      );
    const res = await fetch(api + "/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + f.key.value,
        },
        body: JSON.stringify({ rows: parsed.data }),
      }),
      result = await res.json();
    if (!res.ok) throw Error(result.error);
    dlg.close();
    tab = "mine";
    location.hash = tab;
    await load();
    modal(
      t("Import complete", "تم الاستيراد"),
      `<p>${num(result.count)} ${t("listings added. Matches have been recalculated.", "عقارات أُضيفت. تم إعادة حساب المطابقات.")}</p>`,
    );
  } catch (err) {
    o.textContent = err.message;
  } finally {
    submit.disabled = false;
  }
});
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("button");
  if (!el) return;
  let { action, tab: k, asset, demand, match } = el.dataset;
  if (k) {
    location.hash = k;
    document.body.classList.remove("open");
    return;
  }
  if (asset) {
    const a = A(+asset);
    modal(
      title(a),
      `${a.imageUrl ? `<a href="${e(a.imageUrl)}" target="_blank" rel="noopener"><img class="listingimg" src="${e(a.imageUrl)}" alt="${title(a)}"></a><small>${proof(a)}</small>` : ""}<p>${district(a.district)} · ${tag(a.transactionType)} · ${askPrice(a)}</p><p>${tag(a.propertyType)}${a.bedrooms == null ? "" : " · " + num(a.bedrooms) + " " + t("bedrooms", "غرف نوم")}</p>${a.discrepancyFlag ? `<p class="warn">${e(a.discrepancyFlag)}</p>` : ""}${assetLink(a)}<h3>${t("Demand for this listing", "الطلبات لهذا العقار")}</h3>${matchTable(data.matches.filter((m) => m.assetId === a.id))}`,
    );
  }
  if (demand) {
    const d = D(+demand);
    modal(
      e(d.leadCode),
      `<p>${tag(d.status)} · ${e(d.platform)} · ${e(d.postedDate)}</p><blockquote>${e(d.originalExcerpt)}</blockquote><p>${e(d.conditions || d.disqualificationReason || "")}</p>${leadLink(d)}<h3>${t("Listings for this request", "عقارات لهذا الطلب")}</h3>${matchTable(data.matches.filter((m) => m.demandId === d.id))}`,
    );
  }
  if (match) {
    let [a, d] = match.split(":").map(Number),
      m = data.matches.find((m) => m.assetId === a && m.demandId === d);
    modal(
      t("Match breakdown", "تفاصيل المطابقة"),
      `<h3>${title(A(a))}</h3><p>${e(D(d).leadCode)} · ${num(m.totalScore)} / ${num(100)}</p><dl>${[
        [t("Area", "المنطقة"), m.areaScore, 40],
        [t("Price", "السعر"), m.priceScore, 30],
        [t("Property type", "نوع العقار"), m.typeScore, 20],
        [t("Bedrooms", "الغرف"), m.bedroomScore, 10],
      ]
        .map(([l, s, max]) => `<dt>${l}</dt><dd>${num(s)} / ${num(max)}</dd>`)
        .join(
          "",
        )}</dl><p>${e(m.questionForRequester)}</p><p>${t("What to verify", "ما يجب التحقق منه")}</p><ul>${m.gaps.map((g) => `<li>${e(g)}</li>`).join("")}</ul>${assetLink(A(a))} &nbsp; ${leadLink(D(d))}`,
    );
  }
  if (action?.startsWith("xlsx-")) {
    el.disabled = true;
    loadExcel()
      .then(() => window.exportMatchPro(company, action.slice(5)))
      .catch(() => alert(t("Export failed. Please retry.", "تعذر التصدير.")))
      .finally(() => (el.disabled = false));
  }
  if (action === "menu") document.body.classList.toggle("open");
  if (action === "close") dlg.close();
  if (action === "lang") {
    ar = !ar;
    localStorage.setItem("mp-language", ar ? "ar" : "en");
    render();
  }
  if (action === "export") {
    download(
      "matches",
      Papa.unparse(
        {
          fields: [
            "assetRef",
            "title",
            "leadCode",
            "listingUrl",
            "demandUrl",
            "transaction",
            "qualification",
            "verify",
            "evidenceScore",
            "area",
            "price",
            "type",
            "bedrooms",
          ],
          data: data.matches.map((m) => [
            A(m.assetId).externalRef,
            A(m.assetId).title,
            D(m.demandId).leadCode,
            A(m.assetId).sourceUrl,
            D(m.demandId).sourceUrl,
            A(m.assetId).transactionType,
            m.tier,
            m.gaps.join("; "),
            m.totalScore,
            m.areaScore,
            m.priceScore,
            m.typeScore,
            m.bedroomScore,
          ]),
        },
        { escapeFormulae: true },
      ),
    );
  }
  if (action === "import") importForm();
  if (action === "template")
    download("inventory-template", cols.join(",") + "\r\n");
});
document.addEventListener("change", (ev) => {
  if (ev.target.id === "demandPlatform" || ev.target.id === "demandTx") {
    if (ev.target.id === "demandPlatform") demandPlatform = ev.target.value;
    else demandTx = ev.target.value;
    rows();
  }
  if (ev.target.id === "supplyArea") {
    supplyArea = ev.target.value;
    rows();
  }
  if (ev.target.id === "mapArea" || ev.target.id === "mapLayer") {
    if (ev.target.id === "mapArea") mapArea = ev.target.value;
    else mapLayer = ev.target.value;
    extraSection();
  }
  if (ev.target.id === "radarMetric") {
    radarMetric = ev.target.value;
    extraSection();
  }
  if (ev.target.id === "valAsset") {
    valID = Number(ev.target.value);
    extraSection();
  }
  if (ev.target.id === "company") location.assign("/" + ev.target.value);
  if (ev.target.id === "filter") {
    filter = ev.target.value;
    rows();
  }
});
document.addEventListener("input", (ev) => {
  if (ev.target.id === "search") {
    query = ev.target.value;
    rows();
  }
});
function route() {
  let k = location.hash.slice(1);
  tab = Object.hasOwn(names(), k) ? k : "overview";
  filter = tab === "demand" ? "live" : "all";
  query = "";
  supplyArea = "";
  demandPlatform = "";
  demandTx = "";
  if (data) render();
}
window.addEventListener("hashchange", route);
async function load() {
  const r = await fetch(api + "/workspace");
  if (!r.ok) throw Error("Workspace unavailable");
  data = await r.json();
  route();
}
let excelReady;
function loadExcel() {
  const script = (src) =>
    new Promise((ok, no) => {
      const s = document.createElement("script");
      s.onload = ok;
      s.onerror = no;
      s.src = "/static/" + src;
      document.head.appendChild(s);
    });
  return (excelReady ||= script("exceljs.min.js")
    .then(() => script("excel-export.js"))
    .catch((err) => {
      excelReady = null;
      throw err;
    }));
}
load()
  .then(startMonitor)
  .catch(
    () =>
      (app.textContent = t(
        "Workspace could not load. Please refresh to retry.",
        "تعذر تحميل مساحة العمل. يرجى تحديث الصفحة.",
      )),
  );

function benchmarks() {
  const block = (h, rows) =>
    `<section class="panel"><div class="panelhead"><h2>${h}</h2></div><div class="bars">${rows.map(([k, v]) => `<div><span>${e(k)}</span><div class="track"><i style="width:${(v / Math.max(...rows.map((x) => x[1]))) * 100}%"></i></div><b>${num(v)}</b></div>`).join("")}</div></section>`;
  return `<div class="charts benchmark-charts">${block(
    t(
      "Registered apartment sales · median QAR/m²",
      "بيع الشقق المسجل · وسيط السعر للمتر",
    ),
    MOJ_SALES_BENCHMARK.map((x) => [ar ? x.zoneAr : x.zone, x.medianPerSqm]),
  )}${block(
    t(
      "Archived portal traffic · Nov 2026 visits",
      "زيارات البوابات المؤرشفة · نوفمبر ٢٠٢٦",
    ),
    SIMILARWEB_BENCHMARK.slice(0, 2).map((x) => [x.domain, x.nov2026Visits]),
  )}</div>`;
}
function zones() {
  return [
    ...new Set(
      [
        ...data.assets.map((a) => a.district),
        ...active().flatMap(requestedZones),
      ].filter(Boolean),
    ),
  ].sort();
}
function extraSection() {
  const heading = (lead, action = "") =>
    `<div class="sectionhead"><div><small class="eyebrow">${brand()}</small><h1>${names()[tab]}</h1><p>${lead}</p></div>${action}</div>`;
  const view = $("#body");
  if (tab === "mine") {
    const owned = data.assets.filter((a) => a.sourceType === "user_uploaded");
    view.innerHTML =
      heading(
        t(
          "Listings imported into this agency workspace and the requests that match them.",
          "العقارات المرفوعة لمساحة الشركة والطلبات المطابقة لها.",
        ),
        btn(
          "import",
          "upload",
          t("Upload asset CSV", "رفع ملف عقارات"),
          "primary",
        ),
      ) +
      (owned.length
        ? gallery(owned)
        : empty(
            t(
              "No uploaded assets yet. Import a CSV to match your listings against the demand register.",
              "لم تُرفع عقارات بعد. ارفع ملف CSV لعرض كل عقار بجانب الطلبات المطابقة.",
            ),
            true,
          ));
    return;
  }
  if (tab === "map") {
    stopRadar();
    const q = encodeURIComponent((mapArea ? mapArea + ", " : "") + "Qatar"),
      a = data.assets.filter(
        (a) =>
          (!mapArea || a.district === mapArea) &&
          (mapLayer === "all" ||
            (mapLayer === "assets" && a.sourceType !== "user_uploaded") ||
            (mapLayer === "mine" && a.sourceType === "user_uploaded")),
      ),
      d = (
        mapLayer === "review"
          ? data.demands.filter((x) => x.status === "review")
          : active()
      ).filter(
        (d) =>
          (!mapArea || requestedZones(d).includes(mapArea)) &&
          (mapLayer === "all" ||
            mapLayer === "demand" ||
            mapLayer === "review"),
      );
    const marketAssets = data.assets.filter(
      (x) => !mapArea || x.district === mapArea,
    );
    const priceRows = ["rent", "sale"].flatMap((tx) =>
      [false, true]
        .map((from) => ({ tx, from, ...marketQuote(marketAssets, tx, from) }))
        .filter((r) => r.count),
    );
    const summary = `<section class="map-brief"><small class="eyebrow">${t("AGENCY MARKET SNAPSHOT", "لقطة سوق الشركة")}</small><h2>${mapArea ? district(mapArea) : t("All inventory districts", "كل مناطق المحفظة")}</h2><p>${t("Median advertised prices for this agency only. Starting offers are shown separately; these are not completed transactions.", "وسيط الأسعار المعلنة لهذه الشركة فقط. أسعار البداية منفصلة، وليست أسعار صفقات مسجلة.")}</p><div class="quote-strip">${priceRows.map((r) => `<div><small>${tag(r.tx)} · ${r.from ? t("starting offers", "أسعار البداية") : t("asking prices", "الأسعار المطلوبة")}</small><strong>${num(r.median)} QAR${r.tx === "rent" ? t(" / mo", " / شهر") : ""}</strong><small>${num(r.count)} ${t("records", "سجلات")}</small></div>`).join("") || t("No advertised price sample.", "لا توجد عينة أسعار.")}</div></section>`;
    view.innerHTML =
      heading(
        t(
          "Explore district locations and inspect the supply and demand recorded there. District positions are not exact unit addresses.",
          "استكشف المناطق وعقاراتها وطلباتها. موقع المنطقة ليس عنوان الوحدة الدقيق.",
        ),
      ) +
      `<section class="panel"><div class="tool-fields"><label>${t("District", "المنطقة")} <select id="mapArea"><option value="">${t("All Qatar", "كل قطر")}</option>${zones()
        .map(
          (z) =>
            `<option value="${e(z)}" ${mapArea === z ? "selected" : ""}>${district(z)}</option>`,
        )
        .join(
          "",
        )}</select></label><label>${t("Show", "عرض")} <select id="mapLayer">${["all", "assets", "mine", "demand", "review"].map((k) => `<option value="${k}" ${mapLayer === k ? "selected" : ""}>${k === "all" ? t("Active supply & demand", "العرض والطلب النشط") : k === "review" ? tag("review") : names()[k]}</option>`).join("")}</select></label><label>${t("Marker display", "عرض المؤشر")} <select id="radarMetric">${[
        ["counts", t("Supply & demand", "العرض والطلب")],
        ["rent", t("Median rent · asking", "وسيط الإيجار المطلوب")],
        [
          "rentFrom",
          t("Median rent · starting offers", "وسيط إيجارات البداية"),
        ],
        ["sale", t("Median sale · asking", "وسيط البيع المطلوب")],
      ]
        .map(
          ([v, l]) =>
            `<option value="${v}" ${v === radarMetric ? "selected" : ""}>${l}</option>`,
        )
        .join(
          "",
        )}</select></label>${source("https://www.google.com/maps/search/?api=1&query=" + q, t("Open Google Maps", "فتح خرائط جوجل"))}</div><div class="radar-key"><b>${t("Supply", "عقارات")}</b><i>${t("Demand", "طلبات")}</i><span id="radar-count"></span></div><div id="district-radar" aria-label="Supply and demand district markers"></div><p hidden id="tile-note">${t("Some map tiles could not load. Markers and the district index remain available.", "تعذر تحميل بعض مربعات الخريطة، وتظل المؤشرات والقائمة متاحة.")}</p><details><summary>${t("Google Maps district view", "عرض المنطقة على خرائط جوجل")}</summary><iframe class="qatar-map" title="${t("Google map of Qatar", "خريطة قطر من جوجل")}" src="https://maps.google.com/maps?q=${q}&z=${mapArea ? 14 : 8}&output=embed" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></details>${summary}<div class="map-index"><h3>${t("Listing screenshots and matching requests", "لقطات العقارات والطلبات المطابقة")} (${num(a.length)})</h3>${a.length ? gallery(a) : `<p>${t("No listings on this layer.", "لا توجد عقارات في هذه الطبقة.")}</p>`}<details><summary>${names().demand} (${num(d.length)})</summary>${d.map((d) => `<p><button class="textbtn" data-demand="${d.id}">${e(d.leadCode)} · ${district(d.district)}</button> · ${leadLink(d)}</p>`).join("") || "—"}</details></div></section>`;
    drawRadar({
      assets: a,
      demands: d,
      metric: radarMetric,
      districts: data.districts,
      selected: mapArea,
      t,
      onPick: (name) => {
        mapArea = name;
        extraSection();
      },
    });
    return;
  }
  if (tab === "intel") {
    view.innerHTML =
      heading(
        t(
          "Agency portfolio coverage, demand sources and archived Qatar transaction benchmarks.",
          "تغطية محفظة الشركة ومصادر الطلب ومؤشرات صفقات قطر المؤرشفة.",
        ),
      ) +
      `${benchmarks()}<div class="command-actions intel-tools"><button data-tab="map" class="btn primary">${ic("pin")}${t("Explore market map", "استكشف خريطة السوق")}</button><button class="btn" data-tab="workbook">${ic("workbook")}${names().workbook}</button><button class="btn" data-tab="monitor">${ic("monitor")}${names().monitor}</button></div><div class="charts"><section class="panel"><div class="panelhead"><h2>${t("Inventory by district", "المعروض حسب المنطقة")}</h2></div>${bars()}</section><section class="panel"><div class="panelhead"><h2>${t("Demand sources", "مصادر الطلب")}</h2></div>${donut(active())}</section></div><section class="panel"><div class="panelhead"><h2>${t("Registered apartment sales", "صفقات بيع الشقق المسجلة")}</h2><p>${t("MOJ benchmark in the supplied archive · Nov 2025 – Oct 2026. Not live prices.", "مؤشر وزارة العدل في الأرشيف المرفق · نوفمبر ٢٠٢٥ – أكتوبر ٢٠٢٦. ليست أسعارًا لحظية.")}</p></div>${table(
        [
          t("Zone", "المنطقة"),
          t("Sales", "الصفقات"),
          t("Median QAR/m²", "وسيط سعر المتر بالريال"),
        ],
        MOJ_SALES_BENCHMARK.map(
          (x) =>
            `<tr><td>${e(ar ? x.zoneAr : x.zone)}</td><td>${num(x.flatsSold)}</td><td>${num(x.medianPerSqm)}</td></tr>`,
        ),
      )}</section>`;
    return;
  }
  const a = A(valID) || data.assets[0];
  if (!a) {
    view.innerHTML =
      heading(
        t(
          "Select a listing to estimate its value.",
          "اختر عقارًا لتقدير قيمته.",
        ),
      ) + empty(t("No inventory.", "لا توجد عقارات."), true);
    return;
  }
  const benchmark =
    a.propertyType === "apartment" &&
    a.transactionType === "sale" &&
    a.areaSqm > 0 &&
    MOJ_SALES_BENCHMARK.find((x) => x.zone === a.district);
  const peers = data.assets.filter(
    (x) =>
      x.id !== a.id &&
      x.transactionType === a.transactionType &&
      x.propertyType === a.propertyType &&
      x.district === a.district &&
      x.bedrooms === a.bedrooms &&
      !!x.priceFrom === !!a.priceFrom &&
      x.priceQar > 0 &&
      !x.discrepancyFlag,
  );
  let result = "";
  if (benchmark) {
    const estimate = Math.round(a.areaSqm * benchmark.medianPerSqm);
    result = `<h2>${num(estimate)} QAR</h2><p>${num(a.areaSqm)} m² × ${num(benchmark.medianPerSqm)} QAR/m² · ${t("Archived district median, registered apartment sales, Nov 2025 – Oct 2026.", "وسيط المنطقة المؤرشف لصفقات بيع الشقق، نوفمبر ٢٠٢٥ – أكتوبر ٢٠٢٦.")}</p>`;
  } else if (peers.length >= 2) {
    const prices = peers.map((x) => x.priceQar).sort((a, b) => a - b),
      mid = Math.floor(prices.length / 2),
      med =
        prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
    result = `<h2>${num(med)} QAR ${a.transactionType === "rent" ? t("/ month", "/ شهر") : ""}</h2><p>${t("Median asking price of comparable agency records, not completed transactions. Same district, type, transaction and bedrooms.", "وسيط الأسعار المعروضة لعقارات الشركة المشابهة، وليس أسعار صفقات فعلية. نفس المنطقة والنوع والمعاملة وعدد الغرف.")}</p><p>${num(prices[0])} – ${num(prices.at(-1))} QAR · ${num(peers.length)} ${t("comparables", "عقارات للمقارنة")}</p>${peers.map((x) => `<p>${title(x)} · ${askPrice(x)} · ${assetLink(x)}</p>`).join("")}`;
  } else {
    result = `<h2>${t("Insufficient comparable evidence", "بيانات المقارنة غير كافية")}</h2><p>${t("No applicable registered-sale benchmark or two comparable asking prices. No estimate is issued.", "لا يتوفر مؤشر بيع مناسب أو سعران لعقارين مشابهين، لذلك لم يُحسب تقدير.")}</p>`;
  }
  view.innerHTML =
    heading(
      t(
        "Indicative snapshot estimate only; not a certified appraisal.",
        "تقدير استرشادي من البيانات المتاحة، وليس تثمينًا معتمدًا.",
      ),
    ) +
    `<section class="panel"><div class="tool-fields"><label>${t("Subject listing", "العقار المراد تقييمه")} <select id="valAsset">${data.assets.map((x) => `<option value="${x.id}" ${x.id === a.id ? "selected" : ""}>${title(x)}</option>`).join("")}</select></label></div><div class="pair-grid"><section><small class="eyebrow">${t("ADVERTISED PRICE", "السعر المعلن")}</small><h3>${title(a)}</h3><b>${askPrice(a)}</b><p>${district(a.district)} · ${tag(a.transactionType)}</p>${assetLink(a)}${a.discrepancyFlag ? `<p class="warn">${e(a.discrepancyFlag)}</p>` : ""}</section><section><small class="eyebrow">${t("INDICATIVE VALUE", "القيمة الاسترشادية")}</small>${result}</section></div></section>`;
}
