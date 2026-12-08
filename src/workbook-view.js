let workbook,
  monitor,
  tab = "listings",
  poll,
  mostRecent = 0;
const company = document.body.dataset.company,
  base = "/static/workbook/" + company,
  esc = (x) =>
    String(x ?? "").replace(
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
  ar = () => document.documentElement.lang === "ar",
  t = (a, b) => (ar() ? b : a);
const link = (u, text) =>
  /^https:\/\//.test(u)
    ? `<a class="source" target="_blank" rel="noopener noreferrer" href="${esc(u)}">${esc(text)} ↗</a>`
    : "";
const btn = (key, label) =>
  `<button class="btn" data-wb="${key}">${label}</button>`;
const grid = (headers, rows) =>
  `<div class="scroll"><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
export async function workbookView() {
  const root = document.querySelector("#body");
  root.innerHTML = '<section id="wb" class="panel">…</section>';
  try {
    if (!workbook) {
      const r = await fetch(base + "/snapshot.json");
      if (!r.ok) throw Error();
      workbook = await r.json();
    }
    draw();
  } catch {
    if (document.querySelector("#wb"))
      root.textContent = t("Snapshot could not load.", "تعذر تحميل الملف.");
  }
}
function draw() {
  const v = document.querySelector("#wb");
  if (!v || !workbook) return;
  const { assets, demands, matches, reviews, history } = workbook;
  const shot = (a) =>
    a.image
      ? `<a target="_blank" rel="noopener" href="${esc(a.image)}"><img class="wthumb" src="${esc(a.image)}" alt="Project screenshot"></a><small>${t("Project page, not unit proof", "صفحة المشروع وليست دليلاً على الوحدة")}</small>`
      : t("No unit screenshot", "لا توجد لقطة للوحدة");
  const related = (a) =>
    matches
      .filter((m) => m.asset === a.id && m.status !== "Excluded")
      .map(
        (m) =>
          `${esc(m.demand)} · ${esc(demands.find((d) => d.id === m.demand)?.profile)}`,
      )
      .join("<br>") || "—";
  const labels = {
    listings: t("Listings", "العقارات"),
    demand: t("Demand", "الطلبات"),
    matches: t("Match audit", "تدقيق المطابقات"),
    reviews: t("Review queue", "قائمة المراجعة"),
    history: t("Excluded history", "الطلبات المستبعدة"),
  };
  let content = "";
  if (tab === "listings")
    content = grid(
      [
        labels.listings,
        t("Terms", "الشروط"),
        t("Evidence", "الأدلة"),
        t("Candidate demand", "طلبات محتملة"),
      ],
      assets.map((a) => [
        `${esc(a.id)}<br><b>${esc(a.title)}</b><small>${esc(a.area)}</small>`,
        `${esc(a.tx)} · QAR ${a.price.toLocaleString()}<small>${a.beds} BR · ${a.sqm} m²</small>`,
        shot(a) +
          "<br>" +
          link(
            a.url,
            a.image
              ? t("Project link", "رابط المشروع")
              : t("Agency / category", "الوكالة / الفئة"),
          ),
        related(a),
      ]),
    );
  if (tab === "demand")
    content = grid(
      [
        "Ref",
        labels.demand,
        t("Requirements", "المتطلبات"),
        t("Source", "المصدر"),
      ],
      demands.map((d) => [
        esc(d.id),
        `${esc(d.profile)}<small>${esc(d.tx)} · ${esc(d.area)} · QAR ${d.budget.toLocaleString()}</small>`,
        esc(d.criteria),
        link(d.url, t("Channel only", "القناة فقط")),
      ]),
    );
  if (tab === "matches")
    content = grid(
      [
        labels.listings,
        labels.demand,
        t("Audit", "التدقيق"),
        t("Evidence", "الأدلة"),
      ],
      matches.map((m) => {
        const a = assets.find((x) => x.id === m.asset),
          d = demands.find((x) => x.id === m.demand);
        return [
          `${esc(a.title)}<small>${esc(a.id)} · ${link(a.url, "Source page")}</small>`,
          `${esc(d.profile)}<small>${esc(d.id)} · ${link(d.url, "Channel only")}</small>`,
          `<b>${esc(m.status)}</b><small>${esc(m.notes)}</small><small>${esc(m.submitted || "Additional pair")} · ${m.submittedScore ?? "—"} ${t("submitted points", "نقطة مقدمة")}</small>`,
          shot(a),
        ];
      }),
    );
  if (tab === "reviews" || tab === "history")
    content = grid(
      [
        "Ref",
        t("Subject", "الموضوع"),
        t("Reason", "السبب"),
        t("Action", "الإجراء"),
      ],
      (tab === "reviews" ? reviews : history).map((r) =>
        [
          r[0],
          r[2],
          tab === "reviews" ? r[5] : r[7],
          tab === "reviews" ? r[8] : r[10],
        ].map(esc),
      ),
    );
  v.innerHTML = `<div class="panelhead"><small class="eyebrow">MATCHPRO / XLSX · 08 DEC 2026</small><h1>${t("Workbook snapshot", "لقطة المصنف")}</h1><p>${t("Imported separately from the portfolio. Workbook claims and scores are not verified leads. No direct demand-post links were supplied.", "استيراد مستقل عن المحفظة. درجات المصنف لا تعني طلبات مؤكدة، ولم تُرفق روابط مباشرة للطلبات.")}</p><div class="wbtools">${["demand", "matches"].map((k) => `<a class="btn" download href="${base}/${company}-${k}.xlsx">${t(k === "demand" ? "Demand Excel" : "Matches Excel", k === "demand" ? "إكسل الطلبات" : "إكسل المطابقات")} ↓</a>`).join("")}</div><div class="wbtools">${Object.entries(
    labels,
  )
    .map(([k, l]) =>
      btn(
        k,
        `${l} (${{ listings: assets, demand: demands, matches, reviews, history }[k].length})`,
      ),
    )
    .join("")}</div></div>${content}`;
  v.querySelector(`[data-wb="${tab}"]`)?.classList.add("primary");
}
async function refresh() {
  const res = await fetch(`/api/${company}/monitor`, { cache: "no-store" });
  if (!res.ok) throw Error();
  monitor = await res.json();
  const newest = monitor.events[0]?.id || 0,
    read = Number(localStorage.getItem(company + "-read") || 0);
  if (
    mostRecent &&
    newest > mostRecent &&
    localStorage.getItem(company + "-notify") === "yes" &&
    "Notification" in window &&
    Notification.permission === "granted"
  ) {
    try {
      new Notification("MatchPro · " + company, {
        body: monitor.events[0].message,
      });
    } catch {}
  }
  mostRecent = newest;
  const nav = document.querySelector('.command-head [data-tab="monitor"]');
  if (nav) {
    nav.querySelector("em")?.remove();
    const n = monitor.events.filter((x) => x.id > read).length;
    if (n) nav.insertAdjacentHTML("beforeend", `<em>${n}</em>`);
  }
  if (document.querySelector("#mon")) drawMonitor();
}
function drawMonitor() {
  const el = document.querySelector("#mon");
  if (!el || !monitor) return;
  const { sources, events, items } = monitor;
  el.innerHTML = `<div class="panelhead"><small class="eyebrow">MATCHPRO / MONITOR</small><h1>${t("Source monitor", "متابعة المصادر")}</h1><p>${t("Public-source discoveries are review tips, not active leads. Last checked is not the date of listing verification. Alerts refresh every minute while open.", "النتائج العامة للمراجعة وليست طلبات مؤكدة. تتحدث التنبيهات كل دقيقة أثناء فتح الصفحة.")}</p><div class="wbtools">${btn("refresh", t("Refresh inbox", "تحديث الوارد"))}${btn("read", t("Mark alerts read", "تعليم كمقروء"))}${btn("notify", t("Enable browser alerts", "تفعيل إشعارات المتصفح"))}</div></div>${grid(
    ["Platform", "Status", "Last check (UTC)", "Links", "Notes"],
    sources.map((s) => [
      esc(s.source),
      esc(s.status),
      esc(s.checked),
      s.count,
      esc(s.note),
    ]),
  )}<div class="panelhead"><h2>${t("Notification inbox", "صندوق الإشعارات")}</h2></div>${grid(
    ["UTC", "Update"],
    events.map((n) => [
      esc(n.created),
      esc(n.message) +
        (n.listing_url
          ? " · " + link(n.listing_url, t("Listing", "العقار"))
          : "") +
        (n.url
          ? " · " +
            link(
              n.url,
              n.listing_url
                ? t("Demand post", "الطلب الأصلي")
                : t("Open", "فتح"),
            )
          : ""),
    ]),
  )}<div class="panelhead"><h2>${t("Discovered links", "الروابط المكتشفة")}</h2><p>${t("Previously observed links may have expired. Always confirm the individual source.", "قد تكون الروابط السابقة منتهية. تحقق من المصدر الفردي.")}</p></div>${grid(
    ["Source", "Discovery", "Last seen (UTC)"],
    items.map((x) => [
      esc(x.source),
      link(x.url, x.title) + "<small>" + esc(x.kind) + "</small>",
      esc(x.seen),
    ]),
  )}`;
}
export async function monitorView() {
  document.querySelector("#body").innerHTML =
    '<section class="panel" id="mon">…</section>';
  try {
    await refresh();
  } catch {
    const m = document.querySelector("#mon");
    if (m) m.textContent = "Monitor unavailable; please retry.";
  }
}
export function startMonitor() {
  if (poll) return;
  refresh().catch(() => {});
  poll = setInterval(() => refresh().catch(() => {}), 60000);
}
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-wb]");
  if (!b) return;
  const k = b.dataset.wb;
  if (["listings", "demand", "matches", "reviews", "history"].includes(k)) {
    tab = k;
    draw();
  }
  if (k === "read") {
    localStorage.setItem(company + "-read", mostRecent);
    await refresh();
  }
  if (k === "refresh") await monitorView();
  if (k === "notify") {
    try {
      const ok =
        "Notification" in window &&
        (await Notification.requestPermission()) === "granted";
      localStorage.setItem(company + "-notify", ok ? "yes" : "no");
      b.textContent = ok ? "Alerts enabled" : "Not enabled; use the inbox";
    } catch {
      b.textContent = "Use the in-app inbox";
    }
  }
});
