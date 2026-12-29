"use client";

import React, { useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lightbulb,
  RotateCcw,
  Search,
  Sparkles,
  TrendingUp,
  Upload,
} from "lucide-react";
import {
  cleanAndAnalyzeSheet,
  computeBreakdowns,
  parseSheetBuffer,
  type DateOrderPreference,
  type SheetAnalysisResult,
} from "@/lib/analyzer";
import { SAMPLE_DATASETS } from "@/lib/samples";
import { clearSavedAnalysis, loadLatestAnalysis, saveLatestAnalysis } from "@/lib/storage";
import ChartsSection from "@/components/ChartsSection";
import ColumnBreakdown from "@/components/ColumnBreakdown";

export default function HomePage() {
  const [analysis, setAnalysis] = useState<SheetAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"charts" | "columns" | "data">("charts");
  const [dateOrder, setDateOrder] = useState<DateOrderPreference>("auto");

  const [metric, setMetric] = useState<string | null>(null);
  const [secondaryMetric, setSecondaryMetric] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [dateCol, setDateCol] = useState<string | null>(null);

  const lastFileRef = useRef<{ fileName: string; buffer: ArrayBuffer } | null>(null);

  useEffect(() => {
    loadLatestAnalysis().then((saved) => {
      if (saved) applyResult(saved, false);
    });
  }, []);

  function applyResult(res: SheetAnalysisResult, persist = true) {
    setAnalysis(res);
    setMetric(res.selectedMetric);
    setSecondaryMetric(res.selectedSecondaryMetric);
    setCategory(res.selectedCategory);
    setDateCol(res.selectedDate);
    setError(null);
    setSearch("");
    if (persist) saveLatestAnalysis(res);
  }

  function runInWorker(
    fileName: string,
    buffer: ArrayBuffer,
    targetSheet?: string,
    order: DateOrderPreference = dateOrder
  ): Promise<SheetAnalysisResult> {
    return new Promise((resolve, reject) => {
      if (typeof Worker !== "undefined") {
        try {
          const worker = new Worker(new URL("../workers/sheet.worker.ts", import.meta.url));
          const copy = buffer.slice(0);
          worker.onmessage = (e) => {
            worker.terminate();
            if (e.data.ok) resolve(e.data.result);
            else reject(new Error(e.data.error));
          };
          worker.onerror = () => {
            worker.terminate();
            try {
              const { rows, sheetNames, activeSheet } = parseSheetBuffer(fileName, buffer, targetSheet);
              resolve(cleanAndAnalyzeSheet(fileName, rows, { dateOrder: order, sheetNames, activeSheet }));
            } catch (fallbackErr) {
              reject(fallbackErr);
            }
          };
          worker.postMessage({ fileName, buffer: copy, targetSheet, dateOrder: order }, [copy]);
          return;
        } catch {
          // Fallback below
        }
      }
      const { rows, sheetNames, activeSheet } = parseSheetBuffer(fileName, buffer, targetSheet);
      resolve(cleanAndAnalyzeSheet(fileName, rows, { dateOrder: order, sheetNames, activeSheet }));
    });
  }

  async function handleFile(file: File) {
    setLoading(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      lastFileRef.current = { fileName: file.name, buffer: buf };
      const res = await runInWorker(file.name, buf, undefined, dateOrder);
      applyResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read this file.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSheetSwitch(sheetName: string) {
    if (!lastFileRef.current) return;
    setLoading(true);
    try {
      const res = await runInWorker(
        lastFileRef.current.fileName,
        lastFileRef.current.buffer,
        sheetName,
        dateOrder
      );
      applyResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not switch sheet.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDateOrderChange(nextOrder: DateOrderPreference) {
    setDateOrder(nextOrder);
    if (!lastFileRef.current || !analysis) return;
    setLoading(true);
    try {
      const res = await runInWorker(
        lastFileRef.current.fileName,
        lastFileRef.current.buffer,
        analysis.activeSheet,
        nextOrder
      );
      applyResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not re-analyze date order.");
    } finally {
      setLoading(false);
    }
  }

  function handleSample(sampleId: string) {
    const sample = SAMPLE_DATASETS.find((s) => s.id === sampleId);
    if (!sample) return;
    lastFileRef.current = null;
    const res = cleanAndAnalyzeSheet(sample.fileName, sample.rows, { dateOrder });
    applyResult(res);
  }

  async function handleReset() {
    lastFileRef.current = null;
    setAnalysis(null);
    setError(null);
    await clearSavedAnalysis();
  }

  function updateAxes(
    nextMetric: string | null,
    nextSecondary: string | null,
    nextCat: string | null,
    nextDate: string | null
  ) {
    if (!analysis) return;
    setMetric(nextMetric);
    setSecondaryMetric(nextSecondary);
    setCategory(nextCat);
    setDateCol(nextDate);
    const updated = computeBreakdowns(
      analysis.cleanedRows,
      analysis.columns,
      nextMetric,
      nextSecondary,
      nextCat,
      nextDate
    );
    const nextAnalysis: SheetAnalysisResult = {
      ...analysis,
      selectedMetric: nextMetric,
      selectedSecondaryMetric: nextSecondary,
      selectedCategory: nextCat,
      selectedDate: nextDate,
      timeSeries: updated.timeSeries,
      categoryBreakdown: updated.categoryBreakdown,
      topPerformers: updated.topPerformers,
      insights: [analysis.insights[0], ...updated.insights],
    };
    setAnalysis(nextAnalysis);
    saveLatestAnalysis(nextAnalysis);
  }

  function exportCleanCsv() {
    if (!analysis) return;
    const ws = XLSX.utils.json_to_sheet(analysis.cleanedRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Cleaned_Data");
    XLSX.writeFile(wb, `cleaned_${analysis.fileName.replace(/\.[^.]+$/, "")}.xlsx`);
  }

  const filteredRows = analysis
    ? analysis.cleanedRows
        .filter((r) => {
          if (!search.trim()) return true;
          const q = search.toLowerCase();
          return Object.values(r).some((v) => String(v ?? "").toLowerCase().includes(q));
        })
        .slice(0, 100)
    : [];

  const insightStyle = (type: string) => {
    if (type === "growth") return "bg-emerald-50 border-emerald-200 text-emerald-900";
    if (type === "warning") return "bg-amber-50 border-amber-200 text-amber-900";
    if (type === "opportunity") return "bg-blue-50 border-blue-200 text-blue-900";
    return "bg-slate-100 border-slate-200 text-slate-800";
  };

  const insightIcon = (type: string) => {
    if (type === "growth") return <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />;
    if (type === "warning") return <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />;
    if (type === "opportunity") return <Lightbulb className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />;
    return <CheckCircle2 className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">
                Auto Sheet Analysis System
              </h1>
              <p className="text-xs text-slate-500">
                Drop any business sheet (.xlsx, .csv, .tsv, .json) for auto-cleaning, deep breakdown &amp; visual insights
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <label className="cursor-pointer inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition">
              <Upload className="w-4 h-4" />
              <span>{loading ? "Analyzing..." : "Upload Sheet"}</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                  e.target.value = "";
                }}
              />
            </label>
            {analysis && (
              <>
                <button
                  onClick={exportCleanCsv}
                  className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold px-4 py-2 rounded-lg transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Export Clean Excel</span>
                </button>
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-sm font-medium px-3 py-2 rounded-lg transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>New Sheet</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {!analysis ? (
          <div className="space-y-6">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFile(f);
              }}
              className={`border-2 border-dashed rounded-2xl p-12 text-center transition bg-white ${
                dragOver ? "border-blue-500 bg-blue-50/40" : "border-slate-300"
              }`}
            >
              <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <FileSpreadsheet className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">
                Drop Your Business Sheet Here
              </h2>
              <p className="text-sm text-slate-500 max-w-lg mx-auto mb-6">
                Supports multi-tab Excel (.xlsx, .xls), CSV, TSV, and JSON. Processes off the main thread in a Web Worker, auto-saves in your browser, detects date &amp; currency formats, and generates deep insights.
              </p>
              <label className="cursor-pointer inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-6 py-3 rounded-xl shadow-sm transition">
                <Upload className="w-4 h-4" />
                <span>Choose Sheet File</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.tsv,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Or Try Instantly With a Sample Business Sheet
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SAMPLE_DATASETS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => handleSample(s.id)}
                    className="text-left bg-white hover:border-blue-400 border border-slate-200 rounded-xl p-5 shadow-sm transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-900">{s.label}</span>
                      <span className="text-xs font-medium text-blue-600">Analyze &rarr;</span>
                    </div>
                    <p className="text-xs text-slate-500">{s.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Workbook Tab & Date Format Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
              <div className="flex items-center gap-3 flex-wrap text-xs">
                <span className="font-semibold text-slate-700">File: {analysis.fileName}</span>
                {analysis.sheetNames.length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">Workbook Tab:</span>
                    <select
                      value={analysis.activeSheet}
                      onChange={(e) => handleSheetSwitch(e.target.value)}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800"
                    >
                      {analysis.sheetNames.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Date Format:</span>
                <select
                  value={dateOrder}
                  onChange={(e) => handleDateOrderChange(e.target.value as DateOrderPreference)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800"
                >
                  <option value="auto">Auto ({analysis.dateOrderUsed})</option>
                  <option value="DMY">DD/MM/YYYY</option>
                  <option value="MDY">MM/DD/YYYY</option>
                </select>
              </div>
            </div>

            {/* Top Summary KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs font-medium text-slate-500">Clean Rows</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {analysis.cleanRowCount.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">from {analysis.rawRowCount.toLocaleString()} raw</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs font-medium text-slate-500">Columns Profiled</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{analysis.columnCount}</div>
                <div className="text-[11px] text-slate-400">{analysis.activeSheet}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs font-medium text-slate-500">Duplicates Removed</div>
                <div className="text-2xl font-bold text-amber-600 mt-1">{analysis.duplicatesRemoved}</div>
                <div className="text-[11px] text-slate-400">Auto-deduplicated</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs font-medium text-slate-500">Nulls Cleaned</div>
                <div className="text-2xl font-bold text-blue-600 mt-1">{analysis.nullsCleaned}</div>
                <div className="text-[11px] text-slate-400">Junk values normalized</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm col-span-2 md:col-span-1">
                <div className="text-xs font-medium text-slate-500">Data Quality</div>
                <div className="text-2xl font-bold text-emerald-600 mt-1">{analysis.qualityScore}%</div>
                <div className="text-[11px] text-slate-400">Completeness score</div>
              </div>
            </div>

            {/* Deep Business Insights */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Deep Business Insights &amp; Growth Recommendations
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {analysis.insights.map((ins, i) => (
                  <div key={i} className={`border rounded-xl p-3.5 flex gap-3 ${insightStyle(ins.type)}`}>
                    {insightIcon(ins.type)}
                    <div>
                      <div className="text-sm font-semibold">{ins.title}</div>
                      <div className="text-xs opacity-90 mt-0.5">{ins.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-2 border-b border-slate-200">
              <button
                onClick={() => setActiveTab("charts")}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
                  activeTab === "charts"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Visualizations &amp; Graphs
              </button>
              <button
                onClick={() => setActiveTab("columns")}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
                  activeTab === "columns"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Column-by-Column Breakdown ({analysis.columnCount})
              </button>
              <button
                onClick={() => setActiveTab("data")}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
                  activeTab === "data"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Cleaned Data Explorer ({analysis.cleanRowCount})
              </button>
            </div>

            {activeTab === "charts" && (
              <ChartsSection
                columns={analysis.columns}
                selectedMetric={metric}
                selectedSecondaryMetric={secondaryMetric}
                selectedCategory={category}
                selectedDate={dateCol}
                onMetricChange={(v) => updateAxes(v || null, secondaryMetric, category, dateCol)}
                onSecondaryMetricChange={(v) => updateAxes(metric, v || null, category, dateCol)}
                onCategoryChange={(v) => updateAxes(metric, secondaryMetric, v || null, dateCol)}
                onDateChange={(v) => updateAxes(metric, secondaryMetric, category, v || null)}
                timeSeries={analysis.timeSeries}
                categoryBreakdown={analysis.categoryBreakdown}
              />
            )}

            {activeTab === "columns" && <ColumnBreakdown columns={analysis.columns} />}

            {activeTab === "data" && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
                  <div className="relative w-full max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search any column or value..."
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <span className="text-xs text-slate-500">
                    Showing {filteredRows.length} of {analysis.cleanRowCount} cleaned rows
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        {analysis.headers.map((h) => (
                          <th key={h} className="py-2.5 px-3 font-semibold text-slate-600 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRows.map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50/70">
                          {analysis.headers.map((h) => (
                            <td key={h} className="py-2 px-3 text-slate-800 whitespace-nowrap">
                              {row[h] === null ? (
                                <span className="text-slate-300 italic">null</span>
                              ) : (
                                String(row[h])
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
