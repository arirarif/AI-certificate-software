import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, ok, notFound, serverError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

// GET /api/v1/applications/[id]/ruling
// Authenticated: get the ruling for a specific application
// Applicants can only see their own; staff see any
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const { id } = await params;

    const ruling = await db.ruling.findFirst({
      where: { applicationId: id, status: "active" },
      include: {
        application: {
          select: {
            id: true,
            referenceNo: true,
            contactPersonName: true,
            productName: true,
            importExport: true,
            approvedOn: true,
            approvedBy: true,
            loginId: true,
          },
        },
      },
    });

    if (!ruling) return notFound("Ruling not found for this application");

    // Applicants can only view their own ruling
    if (session.roleCode === "R005" && ruling.application.loginId !== session.sub) {
      return notFound("Ruling not found for this application");
    }

    return ok(ruling);
  } catch (e) {
    console.error("[GET /api/v1/applications/[id]/ruling]", e);
    return serverError();
  }
}
