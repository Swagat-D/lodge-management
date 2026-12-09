import ExcelJS from "exceljs";
import type { Cell, ExportDoc } from "@/lib/reports/export-builders";

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFE5E5E5" },
};

function isPercentHeader(header: string): boolean {
  return /%|occupancy|utilisation/i.test(header);
}

function columnWidth(header: string, rows: Cell[][], colIndex: number): number {
  let max = header.length;
  for (const row of rows) {
    const cell = row[colIndex];
    const len = cell == null ? 0 : String(cell).length;
    if (len > max) max = len;
  }
  return Math.min(50, Math.max(10, max + 2));
}

export async function toXlsxBuffer(doc: ExportDoc): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Lodge Manager";
  workbook.created = new Date();

  for (const sheet of doc.sheets) {
    const ws = workbook.addWorksheet(sheet.name);
    ws.views = [{ state: "frozen", ySplit: 1 }];

    const headerRow = ws.addRow(sheet.headers);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = HEADER_FILL;
    });

    for (const row of sheet.rows) {
      const values = row.map((cell, index) => {
        if (typeof cell === "number") return cell;
        return cell ?? "";
      });
      const excelRow = ws.addRow(values);
      excelRow.eachCell((cell, colNumber) => {
        const header = sheet.headers[colNumber - 1] ?? "";
        if (typeof cell.value === "number" && isPercentHeader(header)) {
          cell.numFmt = "0.0";
        }
      });
    }

    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: sheet.headers.length },
    };

    sheet.headers.forEach((header, index) => {
      const col = ws.getColumn(index + 1);
      col.width = columnWidth(header, sheet.rows, index);
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
