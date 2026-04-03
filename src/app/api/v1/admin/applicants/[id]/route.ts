import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";

// GET /api/v1/admin/applicants/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { id } = await params;

    const applicant = await db.login.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        createdOn: true,
        role: { select: { code: true, name: true } },
        registration: {
          select: {
            id: true,
            name: true,
            email: true,
            mobileNumber: true,
            designation: true,
            applicantType: true,
            bin: true,
            identNo: true,
            photoPath: true,
            status: true,
          },
        },
      },
    });

    if (!applicant || applicant.role.code !== "R005") return notFound("Applicant not found");

    // Get their applications summary
    const loginRecord = await db.login.findUnique({ where: { id }, select: { id: true } });
    const applications = await db.application.findMany({
      where: { loginId: id },
      orderBy: { createdOn: "desc" },
      take: 20,
      select: {
        id: true,
        referenceNo: true,
        status: true,
        productName: true,
        submittedOn: true,
        createdOn: true,
        importExport: true,
      },
    });

    return ok({ applicant, applications });
  } catch (e) {
    console.error("[GET /api/v1/admin/applicants/[id]]", e);
    return serverError();
  }
}
