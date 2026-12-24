import type { SheetData } from "write-excel-file";
import { downloadBlob } from "./download";

/** Writes an .xlsx file in the browser. The library is loaded on first use. */
export async function downloadSheet(
  data: SheetData,
  opts: { fileName: string; sheet: string; columns: { width: number }[]; landscape?: boolean },
): Promise<void> {
  const { default: writeXlsxFile } = await import("write-excel-file");
  const blob = await writeXlsxFile(data, {
    sheet: opts.sheet,
    columns: opts.columns,
    fontFamily: "Nirmala UI",
    fontSize: 11,
    ...(opts.landscape ? { orientation: "landscape" as const } : {}),
  });
  downloadBlob(blob, opts.fileName);
}
