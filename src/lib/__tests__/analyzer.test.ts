import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { cleanAndAnalyzeSheet, computeBreakdowns, parseSheetBuffer } from "../analyzer";

describe("Auto Sheet Analysis System", () => {
  it("cleans messy rows, removes duplicates, profiles columns, and builds insights", () => {
    const rawRows = [
      { Order_ID: "101", Category: "Electronics", Revenue: "₹ 10,000", Cost: "6,000", Date: "12/09/2026" },
      { Order_ID: "101", Category: "Electronics", Revenue: "₹ 10,000", Cost: "6,000", Date: "12/09/2026" },
      { Order_ID: "102", Category: "Apparel", Revenue: "5000", Cost: "N/A", Date: "2026-10-15" },
      { Order_ID: "103", Category: "Electronics", Revenue: "15000", Cost: "9000", Date: "2026-11-20" },
    ];

    const res = cleanAndAnalyzeSheet("test.csv", rawRows);
    assert.equal(res.rawRowCount, 4);
    assert.equal(res.cleanRowCount, 3);
    assert.equal(res.duplicatesRemoved, 1);
    assert.equal(res.nullsCleaned, 1);
    assert.equal(res.selectedMetric, "Revenue");
    assert.equal(res.selectedCategory, "Category");
    assert.equal(res.selectedDate, "Date");
    assert.equal(res.timeSeries.length, 3);
    assert.equal(res.categoryBreakdown[0].name, "Electronics");
    assert.equal(res.categoryBreakdown[0].value, 25000);
    assert.ok(res.insights.length >= 2);
  });

  it("parses multi-sheet Excel (.xlsx) and JSON buffers", () => {
    const ws1 = XLSX.utils.json_to_sheet([
      { Product: "Watch", Sales: 4000, Month: "2026-11-01" },
      { Product: "Shoes", Sales: 6000, Month: "2026-12-01" },
    ]);
    const ws2 = XLSX.utils.json_to_sheet([{ Product: "Jacket", Sales: 9000, Month: "2026-12-15" }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws1, "Q4_Main");
    XLSX.utils.book_append_sheet(wb, ws2, "Winter_Special");
    const xlsxBuf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

    const parsed1 = parseSheetBuffer("sales.xlsx", xlsxBuf);
    assert.equal(parsed1.sheetNames.length, 2);
    assert.equal(parsed1.activeSheet, "Q4_Main");
    assert.equal(parsed1.rows.length, 2);

    const parsed2 = parseSheetBuffer("sales.xlsx", xlsxBuf, "Winter_Special");
    assert.equal(parsed2.activeSheet, "Winter_Special");
    assert.equal(parsed2.rows[0].Product, "Jacket");

    const jsonBuf = Buffer.from(JSON.stringify([{ Product: "Bag", Sales: 2500 }]));
    const parsedJson = parseSheetBuffer("sales.json", jsonBuf);
    assert.equal(parsedJson.rows.length, 1);
    assert.equal(parsedJson.rows[0].Sales, 2500);
  });

  it("auto-detects MM/DD/YYYY vs DD/MM/YYYY and warns on mixed currencies", () => {
    const res = cleanAndAnalyzeSheet("us_mixed.csv", [
      { Category: "Hardware", Revenue: "$1,000", Date: "10/22/2026" },
      { Category: "Software", Revenue: "₹2,000", Date: "11/05/2026" },
    ]);

    assert.equal(res.dateOrderUsed, "MDY");
    assert.equal(res.cleanedRows[0].Date, "2026-10-22");
    assert.equal(res.cleanedRows[1].Date, "2026-11-05");
    assert.ok(res.insights.some((i) => i.title.includes("Mixed Currencies")));
  });

  it("recomputes breakdowns dynamically when axes change", () => {
    const res = cleanAndAnalyzeSheet("multi.csv", [
      { Region: "North", Brand: "A", Sales: 100, Profit: 40, Date: "2026-10-01" },
      { Region: "South", Brand: "B", Sales: 200, Profit: 90, Date: "2026-11-01" },
    ]);

    const updated = computeBreakdowns(res.cleanedRows, res.columns, "Profit", null, "Region", "Date");
    assert.equal(updated.categoryBreakdown[0].name, "South");
    assert.equal(updated.categoryBreakdown[0].value, 90);
  });
});
