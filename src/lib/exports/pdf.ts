import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { APP_NAME } from "@/lib/constants";
import { formatDisplayDate } from "@/lib/dates";
import {
  exportSuccessMessage,
  saveExportedFile,
  type SaveFileResult,
} from "@/lib/exports/save-file";

export type PdfSummaryItem = {
  label: string;
  value: string;
};

export type PdfTableRow = (string | number)[];

export type ExportReportPdfInput = {
  title: string;
  period: string;
  summary: PdfSummaryItem[];
  rows: PdfTableRow[];
  columns?: string[];
  filename?: string;
};

const DEFAULT_COLUMNS = [
  "Date",
  "Agent",
  "PAX",
  "Amount",
  "Paid",
  "Balance",
];

export async function exportReportPdf({
  title,
  period,
  summary,
  rows,
  columns = DEFAULT_COLUMNS,
  filename = "activity-mgmt-report.pdf",
}: ExportReportPdfInput): Promise<SaveFileResult> {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const margin = 14;

  doc.setFontSize(16);
  doc.setTextColor(3, 105, 161);
  doc.text(APP_NAME, margin, 16);

  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(title, margin, 24);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Period: ${period}`, margin, 30);
  doc.text(`Generated: ${formatDisplayDate(new Date())}`, margin, 36);

  let y = 44;
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  const colWidth = (doc.internal.pageSize.getWidth() - margin * 2) / 4;
  summary.forEach((item, index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    const x = margin + col * colWidth;
    const yy = y + row * 12;
    doc.setFont("helvetica", "bold");
    doc.text(item.value, x, yy);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(item.label, x, yy + 5);
    doc.setTextColor(15, 23, 42);
  });

  y += Math.ceil(summary.length / 4) * 12 + 8;

  autoTable(doc, {
    startY: y,
    head: [columns],
    body: rows.map((r) => r.map(String)),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [14, 165, 233], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: margin, right: margin },
  });

  const blob = doc.output("blob");
  return saveExportedFile(blob, filename);
}

export { exportSuccessMessage };
