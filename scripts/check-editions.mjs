// Smoke-test the actual built Workers against disposable in-memory D1 databases.
import assert from "node:assert/strict";
import { readFile, readdir, access } from "node:fs/promises";
import { Miniflare } from "miniflare";
for (const k of ["ibhar", "retaj"]) {
  const binding = k.toUpperCase(),
    other = k === "ibhar" ? "retaj" : "ibhar",
    mf = new Miniflare({
      modules: true,
      script: await readFile(`dist/${k}/_worker.js`, "utf8"),
      d1Databases: [binding],
      bindings: { [binding + "_IMPORT_KEY"]: "test-only" },
      compatibilityDate: "2025-11-01",
    });
  try {
    const db = await mf.getD1Database(binding);
    const files = (await readdir(`migrations/${k}`))
      .filter((n) => n.endsWith(".sql"))
      .sort();
    const sql = (
      await Promise.all(
        files.map((f) => readFile(`migrations/${k}/${f}`, "utf8")),
      )
    ).join("\n");
    for (const line of sql.trim().split("\n"))
      if (line.trim()) await db.prepare(line).run();
    const read = async () =>
      (await mf.dispatchFetch(`http://test/api/${k}/workspace`)).json();
    const before = await read();
    assert.equal(before.assets.length, k === "ibhar" ? 18 : 32);
    assert.equal(before.demands.length, 11);
    for (const a of before.assets) {
      await access(`dist/${k}${a.imageUrl}`);
      assert.ok(!a.sourceUrl.includes("/broker/"));
    }
    assert.ok(
      before.matches.every(
        (m) =>
          before.demands.find((x) => x.id === m.demandId).status === "live",
      ),
    );
    assert.equal(
      (await mf.dispatchFetch(`http://test/api/${other}/workspace`)).status,
      404,
    );
    assert.equal((await mf.dispatchFetch(`http://test/${other}`)).status, 404);
    const row = {
      externalRef: "TEST-1",
      title: "Disposable test listing",
      district: "The Pearl",
      transactionType: "rent",
      propertyType: "apartment",
      sourceUrl: "https://example.com/listing",
      bedrooms: 1,
      priceQar: 5000,
    };
    const put = (rows, key = "test-only") =>
      mf.dispatchFetch(`http://test/api/${k}/import`, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rows }),
      });
    assert.equal((await put([row], "wrong")).status, 403);
    assert.equal((await put([{ ...row, priceQar: 0 }])).status, 400);
    assert.equal((await put([row])).status, 201);
    assert.equal(
      (await put([{ ...row, externalRef: "TEST-2" }, row])).status,
      409,
    );
    const after = await read();
    assert.equal(after.assets.length, before.assets.length + 1);
    assert.ok(after.matches.length > before.matches.length);
    console.log(
      k +
        ": isolation, snapshot, import authorization, validation, matching and atomic rollback passed",
    );
  } finally {
    await mf.dispose();
  }
}
for (const k of ["ibhar", "retaj"]) {
  const base = `dist/${k}/static/workbook/`;
  await assert.rejects(access(base + (k === "ibhar" ? "retaj" : "ibhar")));
  const snap = JSON.parse(await readFile(`${base}${k}/snapshot.json`, "utf8"));
  assert.equal(snap.assets.length, k === "ibhar" ? 12 : 14);
  assert.equal(snap.demands.length, 10);
  assert.equal(
    snap.matches.filter((m) => m.status === "Needs confirmation").length,
    5,
  );
  assert.equal(
    snap.matches.filter((m) => m.status === "Excluded").length,
    k === "ibhar" ? 0 : 4,
  );
}
