import { qualify } from "./qualify";
// Reconcile on the authenticated scanner tick. Replay is safe: one event per pair and evidence signature.
export async function syncMatchAlerts(db) {
  const [aa, dd] = await db.batch(
    ["assets", "demand"].map((t) => db.prepare(`SELECT id,data FROM ${t}`)),
  );
  const rows = (r) =>
    r.results.map((x) => ({ ...JSON.parse(x.data), id: x.id }));
  const demands = rows(dd),
    now = new Date().toISOString(),
    ops = [];
  for (const a of rows(aa))
    for (const d of demands) {
      const m = qualify(a, d);
      if (!m) continue;
      const key = JSON.stringify([
        a.externalRef,
        d.leadCode,
        m.totalScore,
        m.tier,
        a.priceQar,
        d.budgetMaxQar,
        m.gaps,
      ]);
      const msg = `Match review · ${a.externalRef} ↔ ${d.leadCode} · ${a.district} · ${a.transactionType} · QAR ${a.priceQar.toLocaleString("en-US")} · ${m.totalScore}/100 evidence points. ${m.gaps[0] || "Reconfirm availability before contacting."}`;
      ops.push(
        db
          .prepare(
            "INSERT OR IGNORE INTO monitor_events(created,message,url,listing_url,match_key) VALUES(?,?,?,?,?)",
          )
          .bind(now, msg, d.sourceUrl, a.sourceUrl, key),
      );
    }
  let created = 0;
  for (let i = 0; i < ops.length; i += 50) {
    const rs = await db.batch(ops.slice(i, i + 50));
    created += rs.reduce((sum, r) => sum + r.meta.changes, 0);
  }
  return created;
}
