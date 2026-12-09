import { marketQuote } from "./market-summary";
import L from "leaflet";
let liveMap;
export function stopRadar() {
  if (liveMap) {
    liveMap.remove();
    liveMap = null;
  }
}
export function requestedZones(d) {
  try {
    return [...new Set(JSON.parse(d.targetAreas))].filter(
      (z) => !d.nearbyReview?.includes(z),
    );
  } catch {
    return [d.district];
  }
}
export function drawRadar({
  assets,
  demands,
  districts,
  selected,
  onPick,
  t,
  metric = "counts",
}) {
  stopRadar();
  const el = document.getElementById("district-radar"),
    map = L.map(el, { scrollWheelZoom: false, maxZoom: 18, minZoom: 7 });
  liveMap = map;
  const base = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://www.geonames.org/">GeoNames</a>',
  }).addTo(map);
  base.on("tileerror", () => {
    const m = document.querySelector("#tile-note");
    if (m) m.hidden = false;
  });
  const points = [];
  let missing = 0;
  const coord = new Map(districts.map((z) => [z.name, z]));
  const counts = new Map();
  const add = (zone, key) => {
    const c = counts.get(zone) || { s: 0, d: 0 };
    c[key]++;
    counts.set(zone, c);
  };
  assets.forEach((a) => add(a.district, "s"));
  demands.forEach((d) =>
    requestedZones(d).forEach((z) => {
      if (!selected || z === selected) add(z, "d");
    }),
  );
  for (const [name, c] of counts) {
    const z = coord.get(name);
    if (!z || !Number.isFinite(z.lat) || !Number.isFinite(z.lng)) {
      missing++;
      continue;
    }
    const p = [z.lat, z.lng];
    points.push(p);
    const text = `${name}: ${c.s} ${t("supply", "عقار")} · ${c.d} ${t("demand", "طلب")}`;
    const priceView = metric !== "counts";
    const quote = priceView
      ? marketQuote(
          assets.filter((a) => a.district === name),
          metric === "sale" ? "sale" : "rent",
          metric === "rentFrom",
        )
      : null;
    const priceText = quote?.count
      ? new Intl.NumberFormat("en", {
          notation: "compact",
          maximumFractionDigits: 1,
        }).format(quote.median)
      : "—";
    const detail = priceView
      ? `${name} · ${quote.count ? quote.median.toLocaleString() + " QAR · n=" + quote.count : t("No price sample", "لا توجد عينة أسعار")} · ${text}`
      : text;
    const icon = L.divIcon({
      className: "radar-marker",
      iconSize: [56, 26],
      iconAnchor: [28, 13],
      html: priceView
        ? `<b class="price-pin">${priceText}</b>`
        : `${c.s ? `<b>${c.s}</b>` : ""}${c.d ? `<i>${c.d}</i>` : ""}`,
    });
    const tip = document.createElement("span");
    tip.textContent = detail;
    const marker = L.marker(p, { icon, title: detail, alt: detail })
      .bindTooltip(tip)
      .addTo(map)
      .on("click", () => setTimeout(() => onPick(name), 0));
    marker.on("add", () => {
      const el = marker.getElement();
      if (el) {
        el.setAttribute("aria-label", detail);
        el.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            ev.stopPropagation();
            setTimeout(() => onPick(name), 0);
          }
        });
      }
    });
  }
  if (selected && coord.has(selected)) {
    const z = coord.get(selected);
    map.setView([z.lat, z.lng], 14);
  } else if (points.length > 1)
    map.fitBounds(points, { padding: [35, 35], maxZoom: 13 });
  else map.setView(points[0] || [25.29, 51.51], points.length ? 13 : 10);
  document.getElementById("radar-count").textContent =
    `${assets.length} ${t("listings", "عقار")} · ${demands.length} ${t("unique requests", "طلب مميز")} · ${points.length} ${t("mapped areas", "منطقة على الخريطة")}${missing ? " · " + missing + " " + t("areas without confirmed coordinates", "مناطق بدون إحداثيات مؤكدة") : ""}`;
}
