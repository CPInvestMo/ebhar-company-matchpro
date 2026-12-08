import { workbookView, monitorView, startMonitor } from "./workbook-view";
import Papa from "papaparse";
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  dlg = $("#details"),
  company = document.body.dataset.company,
  isI = company === "ibhar",
  api = "/api/" + company;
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
  overview: t("Overview", "نظرة عامة"),
  assets: t("Listing directory", "دليل العقارات"),
  demand: t("Demand feed", "طلبات السوق"),
  workbook: t("Workbook snapshot", "لقطة المصنف"),
  monitor: t("Source monitor", "متابعة المصادر"),
  matches: t("Match explorer", "مستكشف المطابقات"),
});
const tags = {
  live: ["Active", "نشط"],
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
  document.documentElement.lang = ar ? "ar" : "en";
  document.documentElement.dir = ar ? "rtl" : "ltr";
  const n = names();
  app.innerHTML = `<aside class="sidebar"><a class="brand" href="/${company}"><img src="/static/matchpro-logo.webp" alt="MatchPro — The market is talking, are you listening?"></a><small class="slogan">${t("REAL ESTATE INTELLIGENCE", "استخبارات السوق العقاري")}</small><div class="side-label">${t("WORKSPACE", "مساحة العمل")}</div><div class="org"><img class="agencylogo" src="/static/${company}-logo.png" alt="${brand()}"><strong>${brand()}<small>${t("Agency workspace", "مساحة عمل الوكالة")}</small></strong></div><div class="side-label">${t("NAVIGATION", "التنقل")}</div><nav>${Object.entries(
    n,
  )
    .map(
      ([k, v]) =>
        `<button data-tab="${k}" class="${tab === k ? "sel" : ""}">${ic(k)}${v}${k === "assets" ? `<em>${num(data.assets.length)}</em>` : ""}</button>`,
    )
    .join(
      "",
    )}</nav><div class="side-label">${t("TOOLS", "أدوات")}</div><nav>${btn("import", "upload", t("Import listings", "استيراد العقارات"))}${btn("export", "download", t("Export matches", "تصدير المطابقات"))}</nav><div class="sidefoot"><i></i>${t("Qatar market workspace", "مساحة سوق قطر")}<small>MatchPro &nbsp;/&nbsp; ${isI ? "Ibhar" : "Retaj"}</small></div></aside><main><header><div class="crumb"><button class="mobile" data-action="menu" aria-label="Menu">${ic("menu")}</button>${ic("layers")} ${t("Workspace", "مساحة العمل")} <b>/</b> <strong>${n[tab]}</strong></div><div class="actions">${btn("lang", "globe", ar ? "English" : "العربية")} ${document.body.dataset.mode === "preview" ? `<select id="company" aria-label="${t("Company", "الشركة")}"><option value="ibhar" ${isI ? "selected" : ""}>${t("Ibhar Enterprises", "إبهار للمشاريع")}</option><option value="retaj" ${!isI ? "selected" : ""}>${t("Retaj Real Estate", "ريتاج العقارية")}</option></select>` : ""}</div></header><section class="page"><div id="body"></div></section></main>`;
  body();
}
function body() {
  if (tab === "workbook") return workbookView();
  if (tab === "monitor") return monitorView();
  const n = names();
  $("#body").innerHTML =
    tab === "overview"
      ? overview()
      : `<div class="sectionhead"><div><small class="eyebrow">${t("WORKSPACE INTELLIGENCE", "بيانات مساحة العمل")}</small><h1>${n[tab]}</h1><p>${tab === "assets" ? t("Company inventory and original listing sources.", "مخزون الشركة ومصادر الإعلانات الأصلية.") : tab === "matches" ? t("Scores measure documented criteria, not likelihood of closing. Open a pair to see outstanding checks.", "مطابقات العقارات والطلبات النشطة مرتبة حسب الدرجة.") : t("Qatar property requests from the supplied market snapshot.", "طلبات عقارية في قطر من لقطة بيانات السوق.")}</p></div>${tab === "assets" ? btn("import", "upload", t("Import listings", "استيراد العقارات"), "primary") : tab === "matches" ? btn("export", "download", t("Export CSV", "تصدير CSV"), "primary") : ""}</div><section class="panel"><div class="filters"><label>${ic("search")}<input id="search" value="${e(query)}" placeholder="${t("Search records…", "البحث في السجلات…")}"></label><select id="filter" aria-label="${t("Filter records", "تصفية السجلات")}">${(tab === "demand" ? ["all", "live", "historical", "disqualified"] : ["all", "rent", "sale"]).map((s) => `<option value="${s}" ${s === filter ? "selected" : ""}>${s === "all" ? t("All records", "كل السجلات") : tag(s)}</option>`)}</select></div><div id="rows"></div></section>`;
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
function overview() {
  const live = active(),
    sizes = [
      data.assets.length,
      live.length,
      data.matches.length,
      new Set(data.assets.map((a) => a.district)).size,
    ],
    ns = [
      t("Portfolio listings", "عقارات المحفظة"),
      t("Active requests", "الطلبات النشطة"),
      t("Potential matches", "المطابقات المحتملة"),
      t("Inventory districts", "مناطق العقارات"),
    ],
    desc = [
      t("Company inventory", "مخزون الشركة"),
      t("Marked active in snapshot", "نشطة في الأرشيف"),
      t("Evidence-screened pairs", "مطابقات بعد تدقيق البيانات"),
      t("Unique locations", "مواقع متميزة"),
    ];
  return `<div class="sectionhead"><div><small class="eyebrow"><i></i>${t("AGENCY INTELLIGENCE", "معلومات الوكالة")}</small><h1>${t("Workspace overview", "نظرة عامة على مساحة العمل")}</h1><p>${t("A clear view of your inventory, market demand, and matching opportunities.", "نظرة على مخزون العقارات وطلبات السوق وفرص المطابقة.")}</p></div>${btn("export", "download", t("Export matches", "تصدير المطابقات"))}</div><section class="hero"><div><small>${ic("pin")} ${t("DOHA, QATAR", "الدوحة، قطر")}</small><h2>${brand()}</h2><p>${t("Property intelligence workspace", "مساحة المعلومات العقارية")}</p><label>${ic("calendar")} ${t("Demand snapshot · 08 Dec 2026", "لقطة الطلبات · ٨ ديسمبر ٢٠٢٦")}</label></div><img alt="" src="/static/skyline.svg"></section><div class="metrics">${sizes.map((v, i) => `<article><div class="metriclabel"><span class="ico i${i}">${ic(["assets", "demand", "matches", "pin"][i])}</span>${ns[i]}</div><strong>${num(v)}</strong><small>${desc[i]}</small></article>`).join("")}</div><div class="charts"><section class="panel"><div class="panelhead"><small class="eyebrow">${t("PORTFOLIO COVERAGE", "تغطية المحفظة")}</small><h2>${t("Listings by district", "العقارات حسب المنطقة")}</h2><p>${t("Top locations in your inventory", "أبرز مواقع عقاراتك")}</p></div>${bars()}</section><section class="panel"><div class="panelhead"><small class="eyebrow">${t("DEMAND INTELLIGENCE", "تحليل الطلب")}</small><h2>${t("Demand sources", "مصادر الطلب")}</h2><p>${t("Where active requests originated", "مصادر الطلبات النشطة")}</p></div>${donut(live)}</section></div><section class="panel"><div class="rankhead"><div><small class="eyebrow">${t("MATCH ENGINE", "محرك المطابقة")}</small><h2>${t("Top matching opportunities", "أفضل فرص المطابقة")}</h2></div><button data-tab="matches" class="link">${t("View all matches", "عرض كل المطابقات")} ${ic("arrow")}</button></div>${matchTable(data.matches.slice(0, 4))}</section>`;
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
  a.evidenceKind === "record"
    ? t("Archive record • not a portal capture", "سجل أرشيفي • ليس لقطة للموقع")
    : t("Source screenshot", "لقطة من المصدر");
const askPrice = (a) =>
  `${a.priceFrom ? t("From ", "ابتداءً من ") : ""}${num(a.priceQar)} QAR${a.transactionType === "rent" ? t(" / month", " / شهر") : ""}`;
function gallery(assets) {
  return `<div class="evidence-grid">${assets.map((a) => `<article class="evidence-card">${a.imageUrl ? `<a class="capture" href="${e(a.imageUrl)}" target="_blank" rel="noopener"><img loading="lazy" src="${e(a.imageUrl)}" alt="${title(a)}"><span>${proof(a)} ↗</span></a>` : `<div class="nocap">${t("No screenshot supplied", "لم ترفق لقطة شاشة")}</div>`}<div class="cardtext"><small>${tag(a.transactionType)} · ${district(a.district)}</small><h3><button class="textbtn" data-asset="${a.id}">${title(a)}</button></h3><p>${askPrice(a)}</p><footer>${assetLink(a)}<button class="link" data-asset="${a.id}">${num(data.matches.filter((m) => m.assetId === a.id).length)} ${t("leads", "طلبات")}</button></footer></div></article>`).join("")}</div>`;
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
        (filter === "all" || x.transactionType === filter) && searchable(x),
    ),
    d = data.demands.filter(
      (x) => (filter === "all" || x.status === filter) && searchable(x),
    );
  $("#rows").innerHTML =
    tab === "matches"
      ? matchTable(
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
          ? table(
              [
                t("Request", "الطلب"),
                t("Source", "المصدر"),
                t("District", "المنطقة"),
                t("Status", "الحالة"),
              ],
              d.map(
                (x) =>
                  `<tr><td><button class="textbtn" data-demand="${x.id}">${e(x.leadCode)} · ${tag(x.transactionType)} · ${tag(x.propertyType)}</button><small>${e(x.budgetNote)}</small><small>${e(x.originalExcerpt?.slice(0, 145))}</small></td><td>${e(x.platform)}<small>${leadLink(x)}</small></td><td>${district(x.district)}</td><td><span class="badge ${x.status}">${tag(x.status)}</span></td></tr>`,
              ),
            )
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
    tab = "assets";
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
  filter = "all";
  query = "";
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
