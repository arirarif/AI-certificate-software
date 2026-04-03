import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, serverError } from "@/lib/api";

// GET /api/v1/admin/email-templates
// List all email templates — Super Admin only (R001)
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001"]);
    if ("status" in session) return session;

    const templates = await db.messageTemplate.findMany({
      orderBy: { key: "asc" },
      select: {
        id: true,
        key: true,
        subject: true,
        type: true,
        status: true,
        editedOn: true,
        editedBy: true,
        createdOn: true,
      },
    });

    return ok(templates);
  } catch (err) {
    console.error("[GET /api/v1/admin/email-templates]", err);
    return serverError();
  }
}
