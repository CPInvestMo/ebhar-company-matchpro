import { syncMatchAlerts } from "./match-alerts";
import { registerMonitor } from "./monitor";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { qualify } from "./qualify";
import { QATAR_DISTRICTS } from "./marketData";
declare const BUILD_MODE: string;
const app = new Hono();
const enabled = (k: string) =>
  ["ibhar", "retaj"].includes(k) &&
  (BUILD_MODE === "preview" || BUILD_MODE === k);
app.get("/", (c) =>
  c.redirect("/" + (BUILD_MODE === "retaj" ? "retaj" : "ibhar")),
);
app.get("/static/*", (c) => c.env.ASSETS.fetch(c.req.raw));
app.get("/:company", (c) => {
  const k = c.req.param("company");
  if (!enabled(k)) return c.notFound();
  return c.html(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#122d34"><title>${k === "ibhar" ? "Ibhar Enterprises" : "Retaj Real Estate"} · MatchPro</title><link rel="icon" href="/static/matchpro-icon.webp"><link rel="stylesheet" href="/static/leaflet.css"><link rel="stylesheet" href="/static/app.css"></head><body data-company="${k}" data-mode="${BUILD_MODE}"><div id="app" aria-live="polite">Loading workspace…</div><dialog id="details"></dialog><script src="/static/client.js" defer></script></body></html>`,
  );
});
app.use("/api/:company/*", async (c, next) => {
  const k = c.req.param("company");
  if (!enabled(k)) return c.notFound();
  c.set("db", c.env[k.toUpperCase()]);
  await next();
});
registerMonitor(app);
app.post("/api/:company/match-alerts", async (c) => {
  const key = c.env[c.req.param("company").toUpperCase() + "_MONITOR_KEY"];
  if (!key || c.req.header("Authorization") !== `Bearer ${key}`)
    return c.json({ error: "Monitor key required" }, 403);
  return c.json({ created: await syncMatchAlerts(c.get("db")) });
});
app.get("/api/:company/workspace", async (c) => {
  const db = c.get("db");
  const rows = await db.batch(
    ["assets", "demand"].map((t) =>
      db.prepare(`SELECT id,data FROM ${t} ORDER BY id`),
    ),
  );
  const [assets, demands] = rows.map((r) =>
    r.results.map((x) => ({ ...JSON.parse(x.data), id: x.id })),
  );
  const matches = assets
    .flatMap((a) => demands.map((d) => qualify(a, d)).filter(Boolean))
    .sort((a, b) => b.totalScore - a.totalScore);
  return c.json({
    assets,
    demands,
    matches,
    districts: QATAR_DISTRICTS.map(({ name, nameAr, lat, lng }) => ({
      name,
      nameAr,
      lat,
      lng,
    })),
  });
});
app.post(
  "/api/:company/import",
  bodyLimit({
    maxSize: 256000,
    onError: (c) => c.json({ error: "File too large" }, 413),
  }),
  async (c) => {
    const key = c.env[c.req.param("company").toUpperCase() + "_IMPORT_KEY"];
    if (!key || c.req.header("Authorization") !== `Bearer ${key}`)
      return c.json(
        { error: "A valid workspace import key is required." },
        403,
      );
    let rows;
    try {
      rows = (await c.req.json()).rows;
    } catch {
      return c.json({ error: "Invalid JSON" }, 400);
    }
    if (!Array.isArray(rows) || !rows.length || rows.length > 100)
      return c.json({ error: "Import 1–100 rows at a time." }, 400);
    const db = c.get("db"),
      ops = [],
      refs = new Set();
    for (const [i, r] of rows.entries()) {
      const str = (k) => (typeof r?.[k] === "string" ? r[k].trim() : "");
      const externalRef = str("externalRef"),
        title = str("title"),
        district = str("district"),
        transactionType = str("transactionType"),
        propertyType = str("propertyType"),
        priceQar = Number(r?.priceQar),
        bedrooms = Number(r?.bedrooms),
        sourceUrl = str("sourceUrl");
      if (
        !externalRef ||
        externalRef.length > 100 ||
        refs.has(externalRef) ||
        !title ||
        title.length > 250 ||
        !QATAR_DISTRICTS.some((d) => d.name === district) ||
        !["rent", "sale"].includes(transactionType) ||
        ![
          "villa",
          "apartment",
          "office",
          "studio",
          "shop",
          "building",
        ].includes(propertyType) ||
        !Number.isSafeInteger(priceQar) ||
        priceQar <= 0 ||
        r?.bedrooms == null ||
        String(r.bedrooms).trim() === "" ||
        !Number.isSafeInteger(bedrooms) ||
        bedrooms < 0 ||
        bedrooms > 100 ||
        (sourceUrl && !/^https?:\/\/[^\s]+$/i.test(sourceUrl))
      )
        return c.json(
          {
            error: `Invalid or duplicate data in row ${i + 1}. Check template values and district spelling.`,
          },
          400,
        );
      refs.add(externalRef);
      ops.push(
        db.prepare("INSERT INTO assets(ref,data) VALUES(?,?)").bind(
          externalRef,
          JSON.stringify({
            externalRef,
            title,
            district,
            transactionType,
            propertyType,
            priceQar,
            bedrooms,
            sourceUrl: sourceUrl || null,
            portal: "CSV",
            sourceType: "user_uploaded",
          }),
        ),
      );
    }
    try {
      await db.batch(ops);
    } catch (e) {
      if (String(e).includes("UNIQUE"))
        return c.json(
          { error: "Reference already exists. No rows imported." },
          409,
        );
      throw e;
    }
    return c.json({ count: ops.length }, 201);
  },
);
export default app;
