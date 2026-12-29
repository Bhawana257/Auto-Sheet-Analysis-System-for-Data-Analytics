import { NextRequest, NextResponse } from "next/server";
import { cleanAndAnalyzeSheet, parseSheetBuffer, type DateOrderPreference } from "@/lib/analyzer";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }
    const targetSheet = formData.get("sheetName")?.toString();
    const dateOrder = (formData.get("dateOrder")?.toString() as DateOrderPreference) || "auto";

    const buffer = await file.arrayBuffer();
    const { rows, sheetNames, activeSheet } = parseSheetBuffer(file.name, buffer, targetSheet);
    const analysis = cleanAndAnalyzeSheet(file.name, rows, {
      dateOrder,
      sheetNames,
      activeSheet,
    });
    return NextResponse.json(analysis);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to analyze sheet";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
