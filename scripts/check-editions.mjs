// Smoke-test the actual built Workers against disposable in-memory D1 databases.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
    const sql = await readFile(`migrations/${k}/0001_snapshot.sql`, "utf8");
    for (const line of sql.trim().split("\n")) await db.prepare(line).run();
    const read = async () =>
      (await mf.dispatchFetch(`http://test/api/${k}/workspace`)).json();
    const before = await read();
    assert.equal(before.assets.length, k === "ibhar" ? 18 : 0);
    assert.equal(before.demands.length, 11);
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
