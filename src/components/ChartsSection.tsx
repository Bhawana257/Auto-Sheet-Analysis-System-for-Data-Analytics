"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryBreakdownItem, ColumnProfile, TimeSeriesPoint } from "@/lib/analyzer";

const COLORS = ["#2563eb", "#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#64748b"];

interface ChartsSectionProps {
  columns: ColumnProfile[];
  selectedMetric: string | null;
  selectedSecondaryMetric: string | null;
  selectedCategory: string | null;
  selectedDate: string | null;
  onMetricChange: (val: string) => void;
  onSecondaryMetricChange: (val: string) => void;
  onCategoryChange: (val: string) => void;
  onDateChange: (val: string) => void;
  timeSeries: TimeSeriesPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
}

export default function ChartsSection({
  columns,
  selectedMetric,
  selectedSecondaryMetric,
  selectedCategory,
  selectedDate,
  onMetricChange,
  onSecondaryMetricChange,
  onCategoryChange,
  onDateChange,
  timeSeries,
  categoryBreakdown,
}: ChartsSectionProps) {
  const numericCols = columns.filter((c) => c.type === "numeric");
  const categoryCols = columns.filter((c) => c.type === "category" || c.type === "text");
  const dateCols = columns.filter((c) => c.type === "date");

  return (
    <div className="space-y-6">
      {/* Interactive Chart Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Customize Deep Breakdown Axes
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Primary Metric</label>
            <select
              value={selectedMetric || ""}
              onChange={(e) => onMetricChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
            >
              <option value="">Row Count</option>
              {numericCols.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Compare Metric</label>
            <select
              value={selectedSecondaryMetric || ""}
              onChange={(e) => onSecondaryMetricChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
            >
              <option value="">None</option>
              {numericCols
                .filter((c) => c.name !== selectedMetric)
                .map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Group By Category</label>
            <select
              value={selectedCategory || ""}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
            >
              <option value="">None</option>
              {categoryCols.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Time Axis (Date)</label>
            <select
              value={selectedDate || ""}
              onChange={(e) => onDateChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
            >
              <option value="">None</option>
              {dateCols.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time-Series Trend */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Time-Series Trend {selectedMetric ? `(${selectedMetric})` : "(Records)"}
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            {selectedDate ? `Grouped monthly by ${selectedDate}` : "No date column detected in sheet"}
          </p>
          {timeSeries.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeSeries}>
                  <defs>
                    <linearGradient id="colorPrimary" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="primarySum"
                    name={selectedMetric || "Count"}
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorPrimary)"
                  />
                  {selectedSecondaryMetric && (
                    <Area
                      type="monotone"
                      dataKey="secondarySum"
                      name={selectedSecondaryMetric}
                      stroke="#10b981"
                      strokeWidth={2}
                      fillOpacity={0}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400 bg-slate-50 rounded-lg">
              Select a Date column to view trend over time
            </div>
          )}
        </div>

        {/* Category Breakdown Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            Breakdown by {selectedCategory || "Category"}
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Top segments ranked by {selectedMetric || "record count"}
          </p>
          {categoryBreakdown.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" name={selectedMetric || "Count"} fill="#2563eb" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400 bg-slate-50 rounded-lg">
              Select a Category column to view breakdown
            </div>
          )}
        </div>

        {/* Share Donut Chart */}
        {categoryBreakdown.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm lg:col-span-2">
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              Segment Share Distribution ({selectedCategory})
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Percentage contribution of each segment to total {selectedMetric || "rows"}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={2}
                    >
                      {categoryBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {categoryBreakdown.slice(0, 6).map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between text-sm border-b border-slate-100 pb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full inline-block"
                        style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                      />
                      <span className="font-medium text-slate-800">{item.name}</span>
                    </div>
                    <div className="text-slate-600">
                      <span className="font-semibold text-slate-900">{item.value.toLocaleString()}</span>{" "}
                      <span className="text-xs text-slate-400">({item.sharePct}%)</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
