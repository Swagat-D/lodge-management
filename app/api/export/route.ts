import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { requirePermission } from "@/lib/auth/guards";
import { AppError } from "@/lib/errors";
import {
  buildGuestRegisterExport,
  buildOccupancyExport,
  buildStayLedgerExport,
  type ExportDoc,
  type ExportMeta,
} from "@/lib/reports/export-builders";
import { toCsv } from "@/lib/reports/csv";
import { resolveRange, type RangePreset } from "@/lib/reports/ranges";
import { toXlsxBuffer } from "@/lib/reports/xlsx";
import { logAudit } from "@/lib/services/audit";
import { getGuestRegister, getOccupancyReport, getStayLedger } from "@/lib/services/reports";
import { getSettings } from "@/lib/services/settings";
import { exportQuerySchema } from "@/lib/validation/export";

function statusForError(error: AppError): number {
  if (error.code === "UNAUTHENTICATED") return 401;
  if (error.code === "FORBIDDEN") return 403;
  if (error.code === "VALIDATION") return 400;
  return 400;
}

function jsonError(error: AppError | ZodError): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: error.issues[0]?.message ?? "Invalid export query." },
      { status: 400 },
    );
  }
  return NextResponse.json({ error: error.message }, { status: statusForError(error) });
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = exportQuerySchema.parse({
      type: url.searchParams.get("type") ?? undefined,
      format: url.searchParams.get("format") ?? undefined,
      preset: url.searchParams.get("preset") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
    });

    const user = await requirePermission("report:read");
    if (parsed.type === "guests" || parsed.type === "stays") {
      await requirePermission("report:guests");
    }

    const settings = await getSettings();
    const tz = settings.timezone;
    const preset: RangePreset =
      parsed.preset ?? (parsed.from && parsed.to ? "custom" : "this-month");
    const range = resolveRange(
      preset,
      new Date(),
      tz,
      preset === "custom" && parsed.from && parsed.to
        ? { from: parsed.from, to: parsed.to }
        : undefined,
    );

    const now = new Date();
    const meta: ExportMeta = {
      lodgeName: settings.lodgeName,
      periodLabel: range.label,
      from: range.from,
      to: range.to,
      generatedAt: now,
      timezone: tz,
    };

    let doc: ExportDoc;
    if (parsed.type === "occupancy") {
      const report = await getOccupancyReport({ from: range.from, to: range.to }, now);
      doc = buildOccupancyExport(report, meta);
    } else if (parsed.type === "guests") {
      const rows = await getGuestRegister({ from: range.from, to: range.to });
      doc = buildGuestRegisterExport(rows, meta);
      await logAudit({
        actorId: user.id,
        action: "EXPORT_GUESTS",
        entity: "stay",
        summary: `Exported guest register ${range.from} → ${range.to}`,
      });
    } else {
      const rows = await getStayLedger({ from: range.from, to: range.to });
      doc = buildStayLedgerExport(rows, meta);
      await logAudit({
        actorId: user.id,
        action: "EXPORT_GUESTS",
        entity: "stay",
        summary: `Exported stay ledger ${range.from} → ${range.to}`,
      });
    }

    const baseName =
      parsed.type === "occupancy" ? "occupancy" : parsed.type === "guests" ? "guests" : "stays";
    const filename = `${baseName}_${range.from}_${range.to}.${parsed.format}`;

    if (parsed.format === "csv") {
      const sheet =
        parsed.type === "occupancy"
          ? (doc.sheets.find((s) => s.name === "Daily") ?? doc.sheets[0]!)
          : doc.sheets[0]!;
      const body = toCsv(sheet.headers, sheet.rows);
      return new NextResponse(body, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const buffer = await toXlsxBuffer(doc);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AppError || error instanceof ZodError) {
      return jsonError(error);
    }
    throw error;
  }
}
