import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, serverError } from "@/lib/api";

// GET /api/v1/approver/queue
// Returns paginated applications for approver:
//   ?queue=pending    → status: FOR_APPROVAL, PENDING  (approval queue)
//   ?queue=approved   → status: APPROVED, APPROVED_HEARING
//   ?queue=all        → all approver-visible statuses
//   ?search=<term>    → filter by referenceNo or productName
//   ?page=1&limit=10
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R004"]);
    if ("status" in session) return session;

    const { searchParams } = new URL(req.url);
    const queue = searchParams.get("queue") ?? "pending";
    const search = searchParams.get("search") ?? "";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 10)));
    const skip = (page - 1) * limit;

    const statusFilter: Record<string, string[]> = {
      pending: ["FOR_APPROVAL", "PENDING"],
      approved: ["APPROVED", "APPROVED_HEARING"],
      all: ["FOR_APPROVAL", "PENDING", "APPROVED", "APPROVED_HEARING", "REJECTED", "HEARING"],
    };

    const statuses = statusFilter[queue] ?? statusFilter["pending"];

    const where = {
      status: { in: statuses },
      ...(search
        ? {
            OR: [
              { referenceNo: { contains: search, mode: "insensitive" as const } },
              { productName: { contains: search, mode: "insensitive" as const } },
              { contactPersonName: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [applications, total] = await db.$transaction([
      db.application.findMany({
        where,
        orderBy: { sentForApprovalOn: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          referenceNo: true,
          status: true,
          productName: true,
          contactPersonName: true,
          applicantType: true,
          importExport: true,
          hsCodeProposedByApplicant: true,
          sentForApprovalOn: true,
          approvedOn: true,
          rejectedOn: true,
          createdOn: true,
        },
      }),
      db.application.count({ where }),
    ]);

    return ok({
      applications,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (e) {
    console.error("[approver/queue]", e);
    return serverError();
  }
}
