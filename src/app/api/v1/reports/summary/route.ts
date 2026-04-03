import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, serverError } from "@/lib/api";

// GET /api/v1/reports/summary
// Returns aggregated stats for the reports/dashboard page.
// Available to: R001, R002, R003, R004 (not applicants)
// Query:
//   ?from=YYYY-MM-DD  — filter applications created on/after this date
//   ?to=YYYY-MM-DD    — filter applications created on/before this date
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003", "R004"]);
    if ("status" in session) return session;

    const { searchParams } = req.nextUrl;
    const fromStr = searchParams.get("from");
    const toStr = searchParams.get("to");

    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (fromStr) {
      const d = new Date(fromStr);
      if (!isNaN(d.getTime())) dateFilter.gte = d;
    }
    if (toStr) {
      const d = new Date(toStr);
      if (!isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        dateFilter.lte = d;
      }
    }

    const where = Object.keys(dateFilter).length > 0 ? { createdOn: dateFilter } : {};

    // 1. Count by status
    const allApps = await db.application.findMany({
      where,
      select: { status: true, createdOn: true, importExport: true, hsCode: true },
    });

    const byStatus: Record<string, number> = {};
    const byMonth: Record<string, number> = {};
    const byImportExport: Record<string, number> = { Import: 0, Export: 0, Other: 0 };
    const byHsChapter: Record<string, number> = {};

    for (const app of allApps) {
      // Status
      byStatus[app.status] = (byStatus[app.status] ?? 0) + 1;

      // Month (YYYY-MM)
      const month = app.createdOn.toISOString().slice(0, 7);
      byMonth[month] = (byMonth[month] ?? 0) + 1;

      // Import/Export
      if (app.importExport === "Import") byImportExport.Import++;
      else if (app.importExport === "Export") byImportExport.Export++;
      else byImportExport.Other++;

      // HS chapter (first 2 digits of HS code)
      if (app.hsCode) {
        const chapter = app.hsCode.replace(/\D/g, "").slice(0, 2) || "Unknown";
        byHsChapter[chapter] = (byHsChapter[chapter] ?? 0) + 1;
      }
    }

    // 2. Status-specific counts for quick cards
    const totalApplications = allApps.length;
    const approved = (byStatus["APPROVED"] ?? 0) + (byStatus["APPROVED_HEARING"] ?? 0);
    const rejected =
      (byStatus["REJECTED"] ?? 0) +
      (byStatus["REJECTED_A"] ?? 0) +
      (byStatus["REVIEW_REJECTED"] ?? 0);
    const pending = byStatus["PENDING"] ?? 0;
    const inProgress =
      (byStatus["SUBMITTED"] ?? 0) +
      (byStatus["ACCEPTED"] ?? 0) +
      (byStatus["FOR_APPROVAL"] ?? 0) +
      (byStatus["HEARING"] ?? 0) +
      (byStatus["DOCUMENT_REQUIRED"] ?? 0) +
      (byStatus["RECEIVED_DOCUMENTS"] ?? 0) +
      (byStatus["DOCUMENT_REQUIRED_A"] ?? 0) +
      (byStatus["RECEIVED_DOCUMENTS_A"] ?? 0) +
      (byStatus["REVIEW"] ?? 0);

    // 3. Monthly series (sorted)
    const monthlySeries = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, count }));

    // 4. Status distribution (sorted by count desc)
    const statusDistribution = Object.entries(byStatus)
      .sort(([, a], [, b]) => b - a)
      .map(([status, count]) => ({ status, count }));

    // 5. Top HS chapters (top 10)
    const topHsChapters = Object.entries(byHsChapter)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([chapter, count]) => ({ chapter, count }));

    // 6. This month / this year counts
    const now = new Date();
    const thisMonthKey = now.toISOString().slice(0, 7);
    const thisYear = now.getFullYear().toString();
    const thisMonthCount = byMonth[thisMonthKey] ?? 0;
    const thisYearCount = Object.entries(byMonth)
      .filter(([m]) => m.startsWith(thisYear))
      .reduce((sum, [, c]) => sum + c, 0);

    return ok({
      summary: {
        total: totalApplications,
        approved,
        rejected,
        pending,
        inProgress,
        thisMonth: thisMonthCount,
        thisYear: thisYearCount,
      },
      byStatus: statusDistribution,
      byImportExport: Object.entries(byImportExport).map(([type, count]) => ({ type, count })),
      monthlySeries,
      topHsChapters,
    });
  } catch (err) {
    console.error("[GET /api/v1/reports/summary]", err);
    return serverError();
  }
}
