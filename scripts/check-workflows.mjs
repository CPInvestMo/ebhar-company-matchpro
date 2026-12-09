// Browser -> built Pages Worker -> disposable D1, including real CSV writes.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { extname } from "node:path";
import { Miniflare } from "miniflare";
import { chromium } from "playwright-core";
import Excel from "exceljs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
try {
  for (const k of ["ibhar", "retaj"]) {
    const u = k.toUpperCase(),
      dir = `dist/${k}`,
      mf = new Miniflare({
        modules: true,
        script: await readFile(dir + "/_worker.js", "utf8"),
        d1Databases: [u],
        bindings: {
          [u + "_MONITOR_KEY"]: "scan-test",
          [u + "_IMPORT_KEY"]: "import-test",
        },
        compatibilityDate: "2025-11-01",
        serviceBindings: {
          ASSETS: async (req) => {
            const path = new URL(req.url).pathname;
            if (!path.startsWith("/static/"))
              return new Response(null, { status: 404 });
            try {
              return new Response(await readFile(dir + path), {
                headers: {
                  "content-type":
                    {
                      ".js": "application/javascript",
                      ".css": "text/css",
                      ".json": "application/json",
                      ".svg": "image/svg+xml",
                      ".jpg": "image/jpeg",
                      ".png": "image/png",
                      ".webp": "image/webp",
                      ".xlsx":
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    }[extname(path)] || "application/octet-stream",
                },
              });
            } catch {
              return new Response(null, { status: 404 });
            }
          },
        },
      });
    try {
      const db = await mf.getD1Database(u);
      for (const file of (await readdir(`migrations/${k}`)).sort()) {
        for (const sql of (
          await readFile(`migrations/${k}/${file}`, "utf8")
        ).split("\n"))
          if (sql.trim()) await db.prepare(sql).run();
      }
      const base = (await mf.ready).origin,
        api = base + "/api/" + k,
        post = (url, obj, key) =>
          fetch(url, {
            method: "POST",
            headers: {
              Authorization: "Bearer " + key,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(obj),
          });
      assert.equal((await fetch(base, { redirect: "manual" })).status, 302);
      assert.equal((await fetch(base + "/unlisted")).status, 404);
      assert.equal((await fetch(base + "/static/not-present.png")).status, 404);
      const scan = {
        source: "Property Finder",
        status: "checked",
        note: "Test fixture",
        items: [],
      };
      assert.equal((await post(api + "/monitor", scan, "wrong")).status, 403);
      assert.equal(
        (
          await post(
            api + "/monitor",
            { ...scan, source: "not configured" },
            "scan-test",
          )
        ).status,
        400,
      );
      assert.equal(
        (await post(api + "/monitor", scan, "scan-test")).status,
        200,
      );
      scan.items = [
        {
          url: "https://www.propertyfinder.qa/en/plp/test",
          title: "Fixture",
          kind: "listing",
        },
      ];
      for (let i = 0; i < 2; i++)
        assert.equal(
          (await post(api + "/monitor", scan, "scan-test")).status,
          200,
        );
      const mon = await (await fetch(api + "/monitor")).json();
      assert.equal(mon.events.length, 2);
      assert.equal(mon.items.length, 1);
      assert.equal(
        (await post(api + "/match-alerts", {}, "wrong")).status,
        403,
      );
      assert.ok(
        (await (await post(api + "/match-alerts", {}, "scan-test")).json())
          .created > 0,
      );
      assert.equal(
        (await (await post(api + "/match-alerts", {}, "scan-test")).json())
          .created,
        0,
      );
      const alert = (await (await fetch(api + "/monitor")).json()).events.find(
        (x) => x.match_key,
      );
      assert.ok(alert.url && alert.listing_url);
      const p = await browser.newPage({
        viewport: { width: 1360, height: 840 },
        acceptDownloads: true,
      });
      p.setDefaultTimeout(6500);
      const errors = [];
      p.on("pageerror", (x) => errors.push(x.message));
      const nav = async (id, selector) => {
        await p.locator(`nav [data-tab="${id}"]`).click();
        await p.locator(selector).first().waitFor();
      };
      await p.goto(base + "/" + k);
      await p.locator(".pair-card").first().waitFor();
      assert.deepEqual(
        await p
          .locator("nav [data-tab]")
          .evaluateAll((es) => es.map((e) => e.dataset.tab)),
        ["overview", "assets", "demand", "mine", "map", "intel", "valuation"],
      );
      await nav("assets", ".supply-pair");
      const pair = p
        .locator(".supply-pair")
        .filter({ has: p.locator(".lead-tile") })
        .first();
      assert.match(
        await pair.locator(".cardtext a.source").getAttribute("href"),
        /^https:/,
      );
      assert.match(
        await pair.locator(".lead-tile a.source").first().getAttribute("href"),
        /^https:/,
      );
      await p.selectOption("#supplyArea", { index: 1 });
      await nav("demand", ".demand-record");
      await p.selectOption("#demandPlatform", "Reddit");
      assert.ok(
        (await p.locator(".demand-record").allTextContents()).every((x) =>
          x.includes("Reddit"),
        ),
      );
      const dl = async (action) => {
        const promise = p.waitForEvent("download");
        await p.click(action);
        const f = await promise;
        if (action.startsWith("#wb")) {
          assert.deepEqual(
            await readFile(await f.path()),
            await readFile(`${dir}/static/workbook/${k}/${k}-matches.xlsx`),
          );
        } else {
          const wb = new Excel.Workbook();
          await wb.xlsx.readFile(await f.path());
          assert.ok(wb.worksheets[0].rowCount > 3);
        }
      };
      await dl("[data-action=xlsx-demand]");
      await nav("mine", "#body [data-action=import]");
      await p.locator("#body [data-action=import]").first().click();
      await p.locator("[name=file]").setInputFiles({
        name: "test.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(
          "externalRef,title,district,transactionType,propertyType,bedrooms,priceQar,sourceUrl\nE2E,Test apartment,The Pearl,rent,apartment,1,5000,https://example.com/listing",
        ),
      });
      await p.fill("[name=key]", "import-test");
      await p.click("#importForm [type=submit]");
      await p.getByRole("heading", { name: "Import complete" }).waitFor();
      await p.click("[data-action=close]");
      await p.locator(".supply-pair .lead-tile").first().waitFor();
      await p.reload();
      await p.locator(".supply-pair .lead-tile").first().waitFor();
      await nav("map", "#mapArea");
      await p.locator(".map-index .capture img").first().waitFor();
      assert.ok(
        await p
          .locator(".map-index .capture img")
          .first()
          .evaluate((img) => img.decode().then(() => img.naturalWidth > 0)),
      );
      await p.selectOption("#radarMetric", k === "ibhar" ? "sale" : "rentFrom");
      await p.locator(".price-pin").first().waitFor();
      assert.ok(
        (await p.locator(".price-pin").allTextContents()).some(
          (x) => x !== "—",
        ),
      );
      assert.match(await p.locator(".quote-strip").innerText(), /QAR/);
      await p.selectOption("#radarMetric", "counts");
      await p.selectOption("#mapLayer", "demand");
      await p.locator(".radar-marker i").first().waitFor();
      await p.locator(".radar-marker").filter({ hasText: /./ }).first().focus();
      await p.keyboard.press("Enter");
      await p.waitForFunction(
        () => document.querySelector("#mapArea").value !== "",
      );
      await p.selectOption("#mapArea", "The Pearl");
      await p.selectOption("#mapLayer", "mine");
      assert.match(
        await p.locator(".qatar-map").getAttribute("src"),
        /The%20Pearl/,
      );
      assert.match(await p.locator(".map-index").innerText(), /Test apartment/);
      await nav("intel", ".benchmark-charts");
      await p.click("#body [data-tab=workbook]");
      await p.locator("#wb [data-wb=matches]").click();
      await dl('#wb a[download][href$="matches.xlsx"]');
      await p.click(".command-head [data-tab=monitor]");
      await p.locator("#mon [data-wb=read]").click();
      await nav("valuation", "#valAsset");
      await p.selectOption("#valAsset", { index: 1 });
      await nav("overview", ".pair-card");
      await dl("[data-action=xlsx-matches]");
      await p.setViewportSize({ width: 390, height: 844 });
      await p.click("[data-action=lang]");
      assert.equal(await p.locator("html").getAttribute("dir"), "rtl");
      for (const [tab, sel] of [
        ["assets", ".supply-pair"],
        ["mine", ".supply-pair"],
        ["valuation", "#valAsset"],
      ]) {
        await nav(tab, sel);
        assert.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
        );
      }
      assert.deepEqual(errors, []);
      await p.close();
      console.log(
        k +
          ": seven tabs, API routes, monitor deduplication, CSV persistence and auto-match, source links, map filters, valuation, Excel and mobile RTL passed",
      );
    } finally {
      await mf.dispose();
    }
  }
} finally {
  await browser.close();
}
