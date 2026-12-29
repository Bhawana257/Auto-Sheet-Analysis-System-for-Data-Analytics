import { cleanAndAnalyzeSheet, parseSheetBuffer, type DateOrderPreference } from "@/lib/analyzer";

export interface WorkerRequest {
  fileName: string;
  buffer: ArrayBuffer;
  targetSheet?: string;
  dateOrder?: DateOrderPreference;
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const { fileName, buffer, targetSheet, dateOrder } = event.data;
    const { rows, sheetNames, activeSheet } = parseSheetBuffer(fileName, buffer, targetSheet);
    const result = cleanAndAnalyzeSheet(fileName, rows, {
      dateOrder: dateOrder || "auto",
      sheetNames,
      activeSheet,
    });
    self.postMessage({ ok: true, result });
  } catch (err) {
    self.postMessage({
      ok: false,
      error: err instanceof Error ? err.message : "Failed to process sheet in worker",
    });
  }
};
