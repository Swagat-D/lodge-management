const BOM = "\uFEFF";
const INJECTION_PREFIX = /^[=+\-@\t\r]/;

function needsQuotes(value: string): boolean {
  return /[",\r\n]/.test(value);
}

function escapeCell(value: string | number | null): string {
  if (value == null) return "";
  let text = typeof value === "number" ? String(value) : value;
  if (INJECTION_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (needsQuotes(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** RFC 4180 CSV with UTF-8 BOM and formula-injection guarding. */
export function toCsv(headers: string[], rows: (string | number | null)[][]): string {
  const lines = [headers.map(escapeCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(","));
  }
  return BOM + lines.join("\r\n") + (lines.length > 0 ? "\r\n" : "");
}
