import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, ok, serverError } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const registration = await db.registration.findFirst({
      where: { loginId: session.sub },
      include: { office: true },
    });

    return ok({
      login_id: session.sub,
      user_id: session.userId,
      role_code: session.roleCode,
      role_name: session.roleName,
      name: registration?.name ?? session.name,
      email: registration?.email ?? session.email,
      mobile_number: registration?.mobileNumber ?? null,
      designation: registration?.designation ?? null,
      office: registration?.office ?? null,
      applicant_type: registration?.applicantType ?? null,
      bin: registration?.bin ?? null,
      ident_no: registration?.identNo ?? null,
      status: registration?.status ?? "active",
    });
  } catch (err) {
    console.error("[GET /api/v1/users/me]", err);
    return serverError();
  }
}
