import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SheetPulse AI — Deep Business Sheet Analyzer",
  description:
    "Upload any business sheet (Excel, CSV, TSV, JSON) for instant cleaning, column-by-column deep breakdown, visual graphs, and actionable growth insights.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
