"use client";

import React from "react";
import type { ColumnProfile } from "@/lib/analyzer";

export default function ColumnBreakdown({ columns }: { columns: ColumnProfile[] }) {
  const typeBadge = (type: ColumnProfile["type"]) => {
    const map = {
      numeric: "bg-blue-50 text-blue-700 border-blue-200",
      category: "bg-emerald-50 text-emerald-700 border-emerald-200",
      date: "bg-purple-50 text-purple-700 border-purple-200",
      text: "bg-slate-100 text-slate-700 border-slate-200",
    };
    return map[type];
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {columns.map((col) => (
        <div key={col.name} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 mb-3">
              <h4 className="font-semibold text-slate-900 text-sm break-all">{col.name}</h4>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${typeBadge(col.type)}`}>
                {col.type.toUpperCase()}
              </span>
            </div>

            <div className="flex gap-4 text-xs text-slate-500 mb-3">
              <span>Filled: <strong className="text-slate-800">{col.nonNullCount}</strong></span>
              <span>Nulls: <strong className="text-slate-800">{col.nullCount}</strong></span>
              <span>Unique: <strong className="text-slate-800">{col.uniqueCount}</strong></span>
            </div>

            {col.numericStats && (
              <div className="grid grid-cols-2 gap-2 bg-slate-50 rounded-lg p-3 text-xs">
                <div><span className="text-slate-500">Sum:</span> <strong className="text-slate-900">{col.numericStats.sum.toLocaleString()}</strong></div>
                <div><span className="text-slate-500">Avg:</span> <strong className="text-slate-900">{col.numericStats.avg.toLocaleString()}</strong></div>
                <div><span className="text-slate-500">Median:</span> <strong className="text-slate-900">{col.numericStats.median.toLocaleString()}</strong></div>
                <div><span className="text-slate-500">StdDev:</span> <strong className="text-slate-900">{col.numericStats.stdDev.toLocaleString()}</strong></div>
                <div><span className="text-slate-500">Min:</span> <strong className="text-slate-900">{col.numericStats.min.toLocaleString()}</strong></div>
                <div><span className="text-slate-500">Max:</span> <strong className="text-slate-900">{col.numericStats.max.toLocaleString()}</strong></div>
              </div>
            )}

            {col.topValues && col.topValues.length > 0 && (
              <div className="space-y-1.5 mt-2">
                {col.topValues.slice(0, 4).map((tv) => (
                  <div key={tv.value} className="text-xs">
                    <div className="flex justify-between text-slate-700 mb-0.5">
                      <span className="truncate max-w-[160px]">{tv.value}</span>
                      <span className="text-slate-500">{tv.count} ({tv.sharePct}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${tv.sharePct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {col.minDate && col.maxDate && (
              <div className="bg-purple-50/60 rounded-lg p-3 text-xs text-purple-900">
                <div>Earliest: <strong>{col.minDate}</strong></div>
                <div>Latest: <strong>{col.maxDate}</strong></div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
