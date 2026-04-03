import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, serverError } from "@/lib/api";

// GET /api/v1/admin/activity-log
// Query: ?page=1&limit=30&q=search&createdBy=userId&from=YYYY-MM-DD&to=YYYY-MM-DD&reference=login
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { searchParams } = req.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "30")));
    const q = searchParams.get("q")?.trim() ?? "";
    const createdBy = searchParams.get("createdBy")?.trim() ?? "";
    const from = searchParams.get("from")?.trim() ?? "";
    const to = searchParams.get("to")?.trim() ?? "";
    const reference = searchParams.get("reference")?.trim() ?? "";
    const skip = (page - 1) * limit;

    const where: object = {
      ...(q ? { description: { contains: q, mode: "insensitive" } } : {}),
      ...(createdBy ? { createdBy: { contains: createdBy, mode: "insensitive" } } : {}),
      ...(reference ? { referenceName: reference } : {}),
      ...(from || to
        ? {
            createdOn: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
    };

    const [total, logs] = await Promise.all([
      db.activityLog.count({ where }),
      db.activityLog.findMany({
        where,
        orderBy: { createdOn: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          description: true,
          referenceId: true,
          referenceName: true,
          createdBy: true,
          createdOn: true,
        },
      }),
    ]);

    // Get distinct reference names for filter options
    const refNames = await db.activityLog.findMany({
      distinct: ["referenceName"],
      select: { referenceName: true },
      orderBy: { referenceName: "asc" },
    });

    return ok({
      logs,
      referenceNames: refNames.map((r) => r.referenceName),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (e) {
    console.error("[GET /api/v1/admin/activity-log]", e);
    return serverError();
  }
}
