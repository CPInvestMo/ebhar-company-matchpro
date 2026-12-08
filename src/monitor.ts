import { bodyLimit } from "hono/body-limit";
const channels: Record<string, string[]> = {
  "Retaj catalog": ["retaj-realestate.com"],
  "Property Finder": ["www.propertyfinder.qa"],
  Saakin: ["www.saakin.qa", "saakin.qa"],
  "Qatar Living": ["www.qatarliving.com", "qatarliving.com"],
  Reddit: ["www.reddit.com", "reddit.com"],
  MzadQatar: ["mzadqatar.com", "www.mzadqatar.com"],
  Facebook: ["www.facebook.com"],
  WhatsApp: [],
};
export function registerMonitor(app) {
  app.get("/api/:company/monitor", async (c) => {
    const db = c.get("db");
    const [sources, events, items] = await db.batch(
      [
        "SELECT * FROM monitor_sources ORDER BY source",
        "SELECT * FROM monitor_events ORDER BY id DESC LIMIT 50",
        "SELECT * FROM monitor_items ORDER BY seen DESC,source,url LIMIT 160",
      ].map((sql) => db.prepare(sql)),
    );
    c.header("Cache-Control", "no-store");
    return c.json({
      sources: sources.results,
      events: events.results,
      items: items.results,
    });
  });
  app.post(
    "/api/:company/monitor",
    bodyLimit({ maxSize: 128000 }),
    async (c) => {
      const key = c.env[c.req.param("company").toUpperCase() + "_MONITOR_KEY"];
      if (!key || c.req.header("Authorization") !== `Bearer ${key}`)
        return c.json({ error: "Monitor credential required" }, 403);
      const p = await c.req.json().catch(() => null);
      if (
        !p ||
        !Object.hasOwn(channels, p.source) ||
        !["checked", "unavailable", "requires access"].includes(p.status) ||
        typeof p.note !== "string" ||
        !Array.isArray(p.items) ||
        p.items.length > 120
      )
        return c.json({ error: "Invalid scan" }, 400);
      const db = c.get("db"),
        now = new Date().toISOString(),
        seen = new Set(),
        items = [];
      for (const x of p.items) {
        let u;
        try {
          u = new URL(x.url);
        } catch {
          return c.json({ error: "Invalid link" }, 400);
        }
        if (
          u.protocol !== "https:" ||
          !channels[p.source].includes(u.hostname) ||
          u.username ||
          u.password ||
          u.port ||
          typeof x.title !== "string" ||
          !["listing", "demand candidate"].includes(x.kind)
        )
          return c.json({ error: "Invalid source item" }, 400);
        if (!seen.has(u.href)) {
          seen.add(u.href);
          items.push({ ...x, url: u.href, title: x.title.slice(0, 260) });
        }
      }
      const prev = await db
        .prepare("SELECT status FROM monitor_sources WHERE source=?")
        .bind(p.source)
        .first();
      const stmts = [];
      const event = (msg, url = null) =>
        db
          .prepare(
            "INSERT INTO monitor_events(created,message,url) VALUES(?,?,?)",
          )
          .bind(now, msg, url);
      if (!prev || prev.status !== p.status)
        stmts.push(event(`${p.source}: ${p.status}. ${p.note.slice(0, 200)}`));
      for (const x of items) {
        if (prev) {
          stmts.push(
            db
              .prepare(
                `INSERT INTO monitor_events(created,message,url) SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM monitor_items WHERE source=? AND url=? AND title=?)`,
              )
              .bind(
                now,
                `${p.source} · New or changed ${x.kind}: ${x.title}`,
                x.url,
                p.source,
                x.url,
                x.title,
              ),
          );
        }
        stmts.push(
          db
            .prepare(
              "INSERT INTO monitor_items(source,url,title,kind,seen) VALUES(?,?,?,?,?) ON CONFLICT(source,url) DO UPDATE SET title=excluded.title,seen=excluded.seen",
            )
            .bind(p.source, x.url, x.title, x.kind, now),
        );
      }
      stmts.push(
        db
          .prepare("INSERT OR REPLACE INTO monitor_sources VALUES(?,?,?,?,?)")
          .bind(p.source, p.status, now, items.length, p.note.slice(0, 280)),
      );
      await db.batch(stmts);
      return c.json({ ok: true, count: items.length });
    },
  );
}
