# Auto-Sheet-Analysis-System-for-Data-Analytics

A Next.js + TypeScript + Tailwind CSS **Deep Business Sheet Analyzer** that automatically cleans messy spreadsheets (`.xlsx`, `.xls`, `.csv`, `.tsv`, `.json`), profiles every column, generates interactive Recharts visualizations, and extracts actionable business growth insights.

## Features
- **Universal Sheet Ingestion**: Upload Excel, CSV, TSV, or JSON files (or test with built-in Daraz & Retail sample datasets).
- **Automatic Cleaning**: Removes duplicate rows, normalizes junk/null values, parses currency strings, and standardizes dates to ISO `YYYY-MM-DD`.
- **Column-by-Column Deep Breakdown**: Auto-detects `numeric`, `category`, `date`, and `text` columns with `Sum`, `Average`, `Median`, `Min`, `Max`, `StdDev`, and top-value share percentages.
- **Interactive Visualizations**: Time-series `AreaChart`, category `BarChart`, and segment share `PieChart` with customizable axes.
- **Clean Export**: Download the cleaned dataset as `.xlsx`.

## Getting Started

```bash
npm install
npm test
npm run build
npm run start
```
