import { NextRequest, NextResponse } from "next/server";
import { cleanAndAnalyzeSheet, parseSheetBuffer } from "@/lib/analyzer";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }
    const buffer = await file.arrayBuffer();
    const rawRows = parseSheetBuffer(file.name, buffer);
    const analysis = cleanAndAnalyzeSheet(file.name, rawRows);
    return NextResponse.json(analysis);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to analyze sheet";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
