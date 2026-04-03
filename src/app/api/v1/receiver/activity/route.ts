import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, serverError } from "@/lib/api";

// GET /api/v1/receiver/activity
// Returns paginated receiver activity log (all application actions)
// Query: ?page=1&limit=20&applicationId=<uuid>
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003"]);
    if ("status" in session) return session;

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? 20)));
    const applicationId = searchParams.get("applicationId") ?? undefined;
    const skip = (page - 1) * limit;

    const where = {
      referenceName: "application",
      ...(applicationId ? { referenceId: applicationId } : {}),
    };

    const [logs, total] = await db.$transaction([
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
      db.activityLog.count({ where }),
    ]);

    return ok({
      logs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (e) {
    console.error("[receiver/activity]", e);
    return serverError();
  }
}
