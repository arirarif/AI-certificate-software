import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, ok, badRequest, serverError } from "@/lib/api";
import { z } from "zod";

const UpdateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  mobile_number: z.string().optional(),
  designation: z.string().optional(),
  bin: z.string().optional(),
  ident_no: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const registration = await db.registration.findFirst({
      where: { loginId: session.sub },
      include: { office: true },
    });

    return ok(registration);
  } catch (err) {
    console.error("[GET /api/v1/users/profile]", err);
    return serverError();
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const body = await req.json().catch(() => null);
    const parsed = UpdateProfileSchema.safeParse(body ?? {});
    if (!parsed.success) return badRequest("Invalid profile data");

    const { name, mobile_number, designation, bin, ident_no } = parsed.data;

    const updated = await db.registration.updateMany({
      where: { loginId: session.sub },
      data: {
        ...(name !== undefined && { name }),
        ...(mobile_number !== undefined && { mobileNumber: mobile_number }),
        ...(designation !== undefined && { designation }),
        ...(bin !== undefined && { bin }),
        ...(ident_no !== undefined && { identNo: ident_no }),
        editedOn: new Date(),
        editedBy: session.userId,
      },
    });

    return ok({ updated: updated.count }, "Profile updated");
  } catch (err) {
    console.error("[PATCH /api/v1/users/profile]", err);
    return serverError();
  }
}
