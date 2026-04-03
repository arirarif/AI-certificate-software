import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, serverError } from "@/lib/api";

// GET /api/v1/receiver/queue
// Returns paginated applications for receiver processing:
//   ?queue=new        → status: Submitted          (New Submission Queue)
//   ?queue=received   → status: ACCEPTED, DOCUMENT_REQUIRED, RECEIVED_DOCUMENTS
//   ?queue=all        → all non-applicant-only statuses
//   ?search=<term>    → filter by referenceNo or productName (case-insensitive)
//   ?page=1&limit=10
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003"]);
    if ("status" in session) return session;

    const { searchParams } = new URL(req.url);
    const queue = searchParams.get("queue") ?? "new";
    const search = searchParams.get("search") ?? "";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 10)));
    const skip = (page - 1) * limit;

    const statusFilter: Record<string, string[]> = {
      new: ["Submitted"],
      received: ["ACCEPTED", "DOCUMENT_REQUIRED", "RECEIVED_DOCUMENTS"],
      all: [
        "Submitted",
        "ACCEPTED",
        "DOCUMENT_REQUIRED",
        "RECEIVED_DOCUMENTS",
        "FOR_APPROVAL",
        "REJECTED_A",
      ],
    };

    const statuses = statusFilter[queue] ?? statusFilter["new"];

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
        orderBy: { submittedOn: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          referenceNo: true,
          status: true,
          productName: true,
          applicantType: true,
          contactPersonName: true,
          importExport: true,
          submittedOn: true,
          acceptedOn: true,
          addDocRequiredOn: true,
          createdOn: true,
        },
      }),
      db.application.count({ where }),
    ]);

    return ok({
      applications,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (e) {
    console.error("[receiver/queue]", e);
    return serverError();
  }
}
