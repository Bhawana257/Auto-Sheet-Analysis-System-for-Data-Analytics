import * as XLSX from "xlsx";

export type ColumnType = "numeric" | "date" | "category" | "text";
export type DateOrderPreference = "auto" | "DMY" | "MDY";

export interface NumericStats {
  sum: number;
  avg: number;
  median: number;
  min: number;
  max: number;
  stdDev: number;
}

export interface CategoryValue {
  value: string;
  count: number;
  sharePct: number;
}

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  nonNullCount: number;
  nullCount: number;
  uniqueCount: number;
  currenciesDetected?: string[];
  numericStats?: NumericStats;
  topValues?: CategoryValue[];
  minDate?: string;
  maxDate?: string;
}

export interface TimeSeriesPoint {
  period: string;
  primarySum: number;
  secondarySum: number;
  count: number;
}

export interface CategoryBreakdownItem {
  name: string;
  value: number;
  secondaryValue: number;
  count: number;
  sharePct: number;
}

export interface InsightItem {
  title: string;
  detail: string;
  type: "growth" | "warning" | "opportunity" | "quality";
}

export interface SheetAnalysisResult {
  fileName: string;
  sheetNames: string[];
  activeSheet: string;
  dateOrderUsed: "DMY" | "MDY";
  rawRowCount: number;
  cleanRowCount: number;
  columnCount: number;
  duplicatesRemoved: number;
  nullsCleaned: number;
  qualityScore: number;
  headers: string[];
  columns: ColumnProfile[];
  cleanedRows: Record<string, string | number | null>[];
  selectedMetric: string | null;
  selectedSecondaryMetric: string | null;
  selectedCategory: string | null;
  selectedDate: string | null;
  timeSeries: TimeSeriesPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  topPerformers: Record<string, string | number | null>[];
  insights: InsightItem[];
}

const JUNK_STRINGS = new Set([
  "",
  "null",
  "none",
  "nil",
  "na",
  "n/a",
  "n.a.",
  "-",
  "--",
  "---",
  "undefined",
  "unknown",
  "nan",
]);

const CURRENCY_REGEX = /[₹$€£]/;

function isJunk(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === "number") return Number.isNaN(val);
  const s = String(val).trim().toLowerCase();
  return JUNK_STRINGS.has(s);
}

export function extractCurrencySymbol(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const m = val.match(CURRENCY_REGEX);
  return m ? m[0] : null;
}

export function parseNumeric(val: unknown): number | null {
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  if (!trimmed || JUNK_STRINGS.has(trimmed.toLowerCase())) return null;
  const cleaned = trimmed.replace(/[₹$€£,\s%]/g, "");
  if (!/^[-+]?\d*\.?\d+$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function detectColumnDateOrder(values: unknown[]): "DMY" | "MDY" {
  let dmyEvidence = 0;
  let mdyEvidence = 0;
  for (const val of values) {
    if (typeof val !== "string") continue;
    const m = val.trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (!m) continue;
    const p1 = Number(m[1]);
    const p2 = Number(m[2]);
    if (p1 > 12 && p2 <= 12) dmyEvidence += 1;
    else if (p2 > 12 && p1 <= 12) mdyEvidence += 1;
  }
  return mdyEvidence > dmyEvidence ? "MDY" : "DMY";
}

export function parseDateString(val: unknown, order: "DMY" | "MDY" = "DMY"): string | null {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val !== "string") return null;
  const s = val.trim();
  if (!s || JUNK_STRINGS.has(s.toLowerCase())) return null;

  const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (!Number.isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
  }

  const slashMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (slashMatch) {
    const [, p1, p2, y] = slashMatch;
    const a = Number(p1);
    const b = Number(p2);
    let day: number;
    let month: number;
    if (a > 12) {
      day = a;
      month = b;
    } else if (b > 12) {
      month = a;
      day = b;
    } else if (order === "MDY") {
      month = a;
      day = b;
    } else {
      day = a;
      month = b;
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const dt = new Date(Date.UTC(Number(y), month - 1, day));
      if (!Number.isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
    }
  }

  if (/[a-zA-Z]{3}/.test(s)) {
    const parsed = Date.parse(s);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString().slice(0, 10);
    }
  }

  return null;
}

export function getWorkbookSheetNames(fileName: string, buffer: ArrayBuffer | Uint8Array): string[] {
  if (fileName.toLowerCase().endsWith(".json")) return ["Sheet1"];
  const wb = XLSX.read(buffer, { type: "array", bookSheets: true });
  return wb.SheetNames.length ? wb.SheetNames : ["Sheet1"];
}

export function parseSheetBuffer(
  fileName: string,
  buffer: ArrayBuffer | Uint8Array,
  targetSheet?: string
): { rows: Record<string, unknown>[]; sheetNames: string[]; activeSheet: string } {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".json")) {
    const text = new TextDecoder("utf-8").decode(buffer);
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed)
      ? parsed
      : parsed?.records || parsed?.data || parsed?.rows || parsed?.items || [parsed];
    if (!Array.isArray(arr)) throw new Error("JSON must contain an array of records.");
    return {
      rows: arr.filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null),
      sheetNames: ["JSON"],
      activeSheet: "JSON",
    };
  }

  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetNames = wb.SheetNames;
  const activeSheet = targetSheet && sheetNames.includes(targetSheet) ? targetSheet : sheetNames[0];
  if (!activeSheet) return { rows: [], sheetNames: [], activeSheet: "" };
  const ws = wb.Sheets[activeSheet];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: null, raw: true });
  return { rows, sheetNames, activeSheet };
}

function pickPreferredColumn(
  columns: ColumnProfile[],
  type: ColumnType,
  priorityKeywords: string[],
  exclude?: string | null
): string | null {
  const candidates = columns.filter((c) => c.type === type && c.name !== exclude);
  if (!candidates.length) return null;

  for (const kw of priorityKeywords) {
    const hit = candidates.find((c) => c.name.toLowerCase().includes(kw));
    if (hit) return hit.name;
  }

  if (type === "category") {
    const goodCard = candidates.find((c) => c.uniqueCount >= 2 && c.uniqueCount <= 30);
    if (goodCard) return goodCard.name;
  }

  if (type === "numeric") {
    const nonId = candidates.find((c) => !/(^id$|_id$|code|zip|phone|sku)/i.test(c.name));
    if (nonId) return nonId.name;
  }

  return candidates[0].name;
}

export function computeBreakdowns(
  cleanedRows: Record<string, string | number | null>[],
  columns: ColumnProfile[],
  selectedMetric: string | null,
  selectedSecondaryMetric: string | null,
  selectedCategory: string | null,
  selectedDate: string | null
): {
  timeSeries: TimeSeriesPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  topPerformers: Record<string, string | number | null>[];
  insights: InsightItem[];
} {
  const timeMap = new Map<string, { primarySum: number; secondarySum: number; count: number }>();
  if (selectedDate) {
    for (const row of cleanedRows) {
      const d = row[selectedDate];
      if (typeof d !== "string" || d.length < 7) continue;
      const period = d.slice(0, 7);
      const pVal = selectedMetric && typeof row[selectedMetric] === "number" ? (row[selectedMetric] as number) : 0;
      const sVal =
        selectedSecondaryMetric && typeof row[selectedSecondaryMetric] === "number"
          ? (row[selectedSecondaryMetric] as number)
          : 0;
      const prev = timeMap.get(period) || { primarySum: 0, secondarySum: 0, count: 0 };
      prev.primarySum += pVal;
      prev.secondarySum += sVal;
      prev.count += 1;
      timeMap.set(period, prev);
    }
  }
  const timeSeries: TimeSeriesPoint[] = Array.from(timeMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, v]) => ({
      period,
      primarySum: Math.round(v.primarySum * 100) / 100,
      secondarySum: Math.round(v.secondarySum * 100) / 100,
      count: v.count,
    }));

  const catMap = new Map<string, { value: number; secondaryValue: number; count: number }>();
  let totalMetricSum = 0;
  if (selectedCategory) {
    for (const row of cleanedRows) {
      const rawCat = row[selectedCategory];
      const cat = rawCat === null || rawCat === "" ? "Uncategorized" : String(rawCat);
      const pVal = selectedMetric && typeof row[selectedMetric] === "number" ? (row[selectedMetric] as number) : 1;
      const sVal =
        selectedSecondaryMetric && typeof row[selectedSecondaryMetric] === "number"
          ? (row[selectedSecondaryMetric] as number)
          : 0;
      totalMetricSum += pVal;
      const prev = catMap.get(cat) || { value: 0, secondaryValue: 0, count: 0 };
      prev.value += pVal;
      prev.secondaryValue += sVal;
      prev.count += 1;
      catMap.set(cat, prev);
    }
  }
  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(catMap.entries())
    .map(([name, v]) => ({
      name,
      value: Math.round(v.value * 100) / 100,
      secondaryValue: Math.round(v.secondaryValue * 100) / 100,
      count: v.count,
      sharePct: totalMetricSum > 0 ? Math.round((v.value / totalMetricSum) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  const topPerformers = selectedMetric
    ? [...cleanedRows]
        .filter((r) => typeof r[selectedMetric] === "number")
        .sort((a, b) => (b[selectedMetric] as number) - (a[selectedMetric] as number))
        .slice(0, 10)
    : cleanedRows.slice(0, 10);

  const insights: InsightItem[] = [];

  // Mixed currency warning
  for (const col of columns) {
    if (col.currenciesDetected && col.currenciesDetected.length > 1) {
      insights.push({
        title: `Mixed Currencies Detected in ${col.name}`,
        detail: `Column '${col.name}' mixes ${col.currenciesDetected.join(" & ")}. Totals may combine different currencies without exchange-rate conversion.`,
        type: "warning",
      });
    }
  }

  if (categoryBreakdown.length > 0 && selectedCategory) {
    const top = categoryBreakdown[0];
    const metricLabel = selectedMetric || "records";
    insights.push({
      title: `Top ${selectedCategory}: ${top.name}`,
      detail: `'${top.name}' drives ${top.sharePct}% of total ${metricLabel} (${top.value.toLocaleString()} across ${top.count} rows).`,
      type: "growth",
    });

    if (categoryBreakdown.length >= 3) {
      const top2Share = Math.round((categoryBreakdown[0].sharePct + categoryBreakdown[1].sharePct) * 10) / 10;
      if (top2Share >= 65) {
        insights.push({
          title: "High Revenue Concentration (Pareto Risk)",
          detail: `Top 2 segments (${categoryBreakdown[0].name} & ${categoryBreakdown[1].name}) account for ${top2Share}% of ${metricLabel}. Diversifying other segments reduces dependency risk.`,
          type: "warning",
        });
      }
    }
  }

  if (timeSeries.length >= 2 && selectedMetric) {
    const prev = timeSeries[timeSeries.length - 2];
    const curr = timeSeries[timeSeries.length - 1];
    if (prev.primarySum > 0) {
      const growth = Math.round(((curr.primarySum - prev.primarySum) / prev.primarySum) * 1000) / 10;
      insights.push({
        title: `${growth >= 0 ? "Positive" : "Negative"} Period Trend (${growth >= 0 ? "+" : ""}${growth}%)`,
        detail: `${selectedMetric} moved from ${prev.primarySum.toLocaleString()} (${prev.period}) to ${curr.primarySum.toLocaleString()} (${curr.period}).`,
        type: growth >= 0 ? "growth" : "warning",
      });
    }
  }

  if (selectedMetric) {
    const colProf = columns.find((c) => c.name === selectedMetric);
    if (colProf?.numericStats) {
      const { avg, max, min, stdDev } = colProf.numericStats;
      if (max > avg + 2 * stdDev && stdDev > 0) {
        insights.push({
          title: `High-Value Outliers in ${selectedMetric}`,
          detail: `Peak value (${max.toLocaleString()}) is significantly above the average (${avg.toLocaleString()}). Study top-performing rows to replicate success.`,
          type: "opportunity",
        });
      }
      if (min < 0) {
        insights.push({
          title: `Negative Values Detected in ${selectedMetric}`,
          detail: `Minimum value is ${min.toLocaleString()}. Review refunds, losses, or negative margins in those rows.`,
          type: "warning",
        });
      }
    }
  }

  return { timeSeries, categoryBreakdown, topPerformers, insights };
}

export function cleanAndAnalyzeSheet(
  fileName: string,
  rawRows: Record<string, unknown>[],
  options: {
    dateOrder?: DateOrderPreference;
    sheetNames?: string[];
    activeSheet?: string;
  } = {}
): SheetAnalysisResult {
  const rawRowCount = rawRows.length;
  if (rawRowCount === 0) {
    throw new Error("The uploaded sheet has no data rows.");
  }

  const headerSet = new Set<string>();
  for (const r of rawRows) {
    for (const k of Object.keys(r)) {
      const cleanKey = k.trim();
      if (cleanKey && !cleanKey.startsWith("__EMPTY")) {
        headerSet.add(cleanKey);
      }
    }
  }
  const headers = Array.from(headerSet);

  let nullsCleaned = 0;
  let duplicatesRemoved = 0;
  const seenSignatures = new Set<string>();
  const intermediateRows: Record<string, unknown>[] = [];

  for (const raw of rawRows) {
    const cleanedObj: Record<string, unknown> = {};
    let hasValue = false;
    for (const h of headers) {
      const rawVal = raw[h];
      if (isJunk(rawVal)) {
        if (rawVal !== null && rawVal !== undefined && rawVal !== "") {
          nullsCleaned += 1;
        }
        cleanedObj[h] = null;
      } else {
        const val = typeof rawVal === "string" ? rawVal.replace(/\s+/g, " ").trim() : rawVal;
        cleanedObj[h] = val;
        hasValue = true;
      }
    }
    if (!hasValue) continue;

    const sig = JSON.stringify(cleanedObj);
    if (seenSignatures.has(sig)) {
      duplicatesRemoved += 1;
      continue;
    }
    seenSignatures.add(sig);
    intermediateRows.push(cleanedObj);
  }

  const columns: ColumnProfile[] = [];
  const colValuesMap = new Map<string, (string | number | null)[]>();
  let dateOrderUsed: "DMY" | "MDY" = options.dateOrder === "MDY" ? "MDY" : "DMY";

  for (const h of headers) {
    const rawVals = intermediateRows.map((r) => r[h]);
    const nonNull = rawVals.filter((v) => v !== null && v !== undefined);
    const nonNullCount = nonNull.length;
    const nullCount = intermediateRows.length - nonNullCount;

    const numericParsed = nonNull.map(parseNumeric);
    const numMatches = numericParsed.filter((v) => v !== null).length;

    const colDateOrder =
      options.dateOrder && options.dateOrder !== "auto"
        ? options.dateOrder
        : detectColumnDateOrder(nonNull);
    const dateParsed = nonNull.map((v) => parseDateString(v, colDateOrder));
    const dateMatches = dateParsed.filter((v) => v !== null).length;

    let colType: ColumnType = "text";
    if (nonNullCount > 0 && numMatches / nonNullCount >= 0.75) {
      colType = "numeric";
    } else if (nonNullCount > 0 && dateMatches / nonNullCount >= 0.75) {
      colType = "date";
      dateOrderUsed = colDateOrder;
    } else {
      const uniqueStrs = new Set(nonNull.map((v) => String(v)));
      if (uniqueStrs.size <= Math.max(25, Math.floor(intermediateRows.length * 0.45))) {
        colType = "category";
      }
    }

    const currencies = new Set<string>();
    const normalizedCol: (string | number | null)[] = rawVals.map((v) => {
      if (v === null || v === undefined) return null;
      if (colType === "numeric") {
        const sym = extractCurrencySymbol(v);
        if (sym) currencies.add(sym);
        return parseNumeric(v);
      }
      if (colType === "date") return parseDateString(v, colDateOrder) ?? String(v);
      return String(v);
    });
    colValuesMap.set(h, normalizedCol);

    const uniqueCount = new Set(normalizedCol.filter((v) => v !== null).map(String)).size;
    const profile: ColumnProfile = {
      name: h,
      type: colType,
      nonNullCount,
      nullCount,
      uniqueCount,
      ...(currencies.size > 0 ? { currenciesDetected: Array.from(currencies) } : {}),
    };

    if (colType === "numeric") {
      const nums = normalizedCol.filter((v): v is number => typeof v === "number").sort((a, b) => a - b);
      if (nums.length > 0) {
        const sum = nums.reduce((acc, n) => acc + n, 0);
        const avg = sum / nums.length;
        const mid = Math.floor(nums.length / 2);
        const median = nums.length % 2 !== 0 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
        const variance = nums.reduce((acc, n) => acc + (n - avg) ** 2, 0) / nums.length;
        profile.numericStats = {
          sum: Math.round(sum * 100) / 100,
          avg: Math.round(avg * 100) / 100,
          median: Math.round(median * 100) / 100,
          min: nums[0],
          max: nums[nums.length - 1],
          stdDev: Math.round(Math.sqrt(variance) * 100) / 100,
        };
      }
    } else if (colType === "date") {
      const dates = normalizedCol.filter((v): v is string => typeof v === "string").sort();
      if (dates.length > 0) {
        profile.minDate = dates[0];
        profile.maxDate = dates[dates.length - 1];
      }
    } else if (colType === "category") {
      const counts = new Map<string, number>();
      for (const v of normalizedCol) {
        if (v === null) continue;
        const s = String(v);
        counts.set(s, (counts.get(s) || 0) + 1);
      }
      profile.topValues = Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([value, count]) => ({
          value,
          count,
          sharePct: nonNullCount > 0 ? Math.round((count / nonNullCount) * 1000) / 10 : 0,
        }));
    }

    columns.push(profile);
  }

  const cleanedRows: Record<string, string | number | null>[] = intermediateRows.map((_, idx) => {
    const row: Record<string, string | number | null> = {};
    for (const h of headers) {
      row[h] = colValuesMap.get(h)?.[idx] ?? null;
    }
    return row;
  });

  const totalCells = cleanedRows.length * headers.length;
  const totalNulls = columns.reduce((acc, c) => acc + c.nullCount, 0);
  const qualityScore = totalCells > 0 ? Math.round(((totalCells - totalNulls) / totalCells) * 1000) / 10 : 100;

  const selectedMetric = pickPreferredColumn(columns, "numeric", [
    "revenue",
    "sales",
    "paid",
    "amount",
    "profit",
    "total",
    "price",
    "value",
    "budget",
  ]);
  const selectedSecondaryMetric = pickPreferredColumn(
    columns,
    "numeric",
    ["profit", "cost", "quantity", "qty", "units", "margin"],
    selectedMetric
  );
  const selectedCategory = pickPreferredColumn(columns, "category", [
    "category",
    "product",
    "item",
    "company",
    "client",
    "brand",
    "region",
    "city",
    "channel",
    "status",
  ]);
  const selectedDate = pickPreferredColumn(columns, "date", ["date", "month", "created", "order", "time"]);

  const { timeSeries, categoryBreakdown, topPerformers, insights } = computeBreakdowns(
    cleanedRows,
    columns,
    selectedMetric,
    selectedSecondaryMetric,
    selectedCategory,
    selectedDate
  );

  insights.unshift({
    title: "Sheet Auto-Cleaned & Validated",
    detail: `Processed ${rawRowCount.toLocaleString()} rows across ${headers.length} columns. Removed ${duplicatesRemoved} duplicate(s), normalized ${nullsCleaned} junk/null cell(s). Data completeness: ${qualityScore}%.`,
    type: "quality",
  });

  return {
    fileName,
    sheetNames: options.sheetNames || ["Sheet1"],
    activeSheet: options.activeSheet || (options.sheetNames?.[0] ?? "Sheet1"),
    dateOrderUsed,
    rawRowCount,
    cleanRowCount: cleanedRows.length,
    columnCount: headers.length,
    duplicatesRemoved,
    nullsCleaned,
    qualityScore,
    headers,
    columns,
    cleanedRows,
    selectedMetric,
    selectedSecondaryMetric,
    selectedCategory,
    selectedDate,
    timeSeries,
    categoryBreakdown,
    topPerformers,
    insights,
  };
}
