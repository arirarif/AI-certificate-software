import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, notFound, badRequest, serverError } from "@/lib/api";
import { z } from "zod";

type Params = { params: Promise<{ key: string }> };

// GET /api/v1/admin/email-templates/[key]
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001"]);
    if ("status" in session) return session;

    const { key } = await params;

    const template = await db.messageTemplate.findUnique({ where: { key } });
    if (!template) return notFound("Template not found");

    return ok(template);
  } catch (err) {
    console.error("[GET /api/v1/admin/email-templates/[key]]", err);
    return serverError();
  }
}

const UpdateSchema = z.object({
  subject: z.string().min(3).max(256).optional(),
  bodyHtml: z.string().min(10).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

// PUT /api/v1/admin/email-templates/[key]
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001"]);
    if ("status" in session) return session;

    const { key } = await params;

    const body = await req.json();
    const parsed = UpdateSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const existing = await db.messageTemplate.findUnique({ where: { key } });
    if (!existing) return notFound("Template not found");

    const updated = await db.messageTemplate.update({
      where: { key },
      data: {
        ...parsed.data,
        editedOn: new Date(),
        editedBy: session.userId,
      },
    });

    return ok(updated, "Template updated");
  } catch (err) {
    console.error("[PUT /api/v1/admin/email-templates/[key]]", err);
    return serverError();
  }
}
