// Loaded on demand. Generate from a fresh workspace response, not cached UI state.
window.exportMatchPro = async function (company, kind) {
  const r = await fetch(`/api/${company}/workspace`, { cache: "no-store" });
  if (!r.ok) throw Error("Could not refresh workspace");
  const data = await r.json(),
    w = new ExcelJS.Workbook(),
    s = w.addWorksheet(kind === "demand" ? "Demand register" : "Match audit");
  const heads =
    kind === "demand"
      ? [
          "Ref",
          "Platform",
          "Status in snapshot",
          "Transaction",
          "Property type",
          "Target area",
          "Budget QAR",
          "Requester excerpt",
          "Requirements",
          "Original post / thread",
          "Source date",
        ]
      : [
          "Listing ref",
          "Listing",
          "Request ref",
          "Request excerpt",
          "Transaction",
          "Asking QAR",
          "Budget QAR",
          "Evidence points",
          "Follow-up",
          "Listing link",
          "Demand post / thread",
          "Image scope",
          "Screenshot / preview",
        ];
  const source = (u, text) =>
    /^https?:\/\//.test(u || "") ? { text, hyperlink: u } : "Unavailable";
  s.columns = heads.map((h) => ({
    width: /excerpt|Listing$|Follow-up|Requirements/.test(h) ? 52 : 24,
  }));
  s.mergeCells(1, 1, 1, heads.length);
  s.getCell("A1").value = `MatchPro · ${company.toUpperCase()} · ${s.name}`;
  s.mergeCells(2, 1, 2, heads.length);
  s.getCell("A2").value =
    `Exported ${new Date().toISOString()} | Export time is not a source verification date.`;
  s.addRow(heads);
  const fill = (color) => ({
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF" + color },
  });
  for (const [i, bg] of [
    [1, "1E293B"],
    [3, kind === "demand" ? "2563EB" : "1E293B"],
  ]) {
    s.getRow(i).height = 28;
    s.getRow(i).eachCell((c) => {
      c.fill = fill(bg);
      c.font = { name: "Segoe UI", bold: true, color: { argb: "FFFFFFFF" } };
    });
  }
  const ids = new Map();
  if (kind === "demand") {
    for (const d of data.demands)
      s.addRow([
        d.leadCode,
        d.platform,
        d.status,
        d.transactionType,
        d.propertyType,
        d.district,
        d.budgetMaxQar,
        d.originalExcerpt,
        d.conditions,
        source(d.sourceUrl, d.threadOnly ? "Request thread" : "Request post"),
        d.postedDate,
      ]);
  } else {
    for (const m of data.matches) {
      const a = data.assets.find((x) => x.id === m.assetId),
        d = data.demands.find((x) => x.id === m.demandId);
      const row = s.addRow([
        a.externalRef,
        a.title,
        d.leadCode,
        d.originalExcerpt,
        a.transactionType,
        a.priceQar,
        d.budgetMaxQar,
        m.totalScore,
        m.gaps.join("; "),
        source(a.sourceUrl, "Listing"),
        source(d.sourceUrl, d.threadOnly ? "Request thread" : "Request post"),
        a.evidenceKind === "pdf_card"
          ? "Supplied PDF listing card · page " + a.evidencePage
          : a.evidenceKind === "record"
            ? "Archive preview, not portal"
            : a.imageUrl
              ? "Source screenshot"
              : "No screenshot",
        "",
      ]);
      if (a.imageUrl?.startsWith("/static/evidence/")) {
        try {
          if (!ids.has(a.imageUrl)) {
            const f = await fetch(a.imageUrl);
            if (!f.ok) throw Error();
            ids.set(
              a.imageUrl,
              w.addImage({ buffer: await f.arrayBuffer(), extension: "jpeg" }),
            );
          }
          s.addImage(ids.get(a.imageUrl), {
            tl: { col: 12, row: row.number - 1 },
            br: { col: 12.9, row: row.number - 0.04 },
            editAs: "oneCell",
          });
          row.height = 73;
        } catch {
          row.getCell(13).value = "Image could not be loaded";
        }
      }
    }
  }
  s.eachRow((r, i) => {
    if (i < 4) return;
    r.height = r.height || 50;
    r.eachCell((c) => {
      c.font = {
        name: "Segoe UI",
        size: 10,
        color: { argb: c.hyperlink ? "FF2563EB" : "FF172B42" },
        underline: !!c.hyperlink,
      };
      c.alignment = { wrapText: true, vertical: "middle" };
      if (i % 2 === 0) c.fill = fill("F1F5F9");
    });
  });
  s.views = [{ state: "frozen", ySplit: 3, xSplit: 1 }];
  s.autoFilter = {
    from: { row: 3, column: 1 },
    to: { row: Math.max(3, s.rowCount), column: heads.length },
  };
  const u = URL.createObjectURL(
    new Blob([await w.xlsx.writeBuffer()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const a = document.createElement("a");
  a.href = u;
  a.download = `${company}-workspace-${kind}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
};
