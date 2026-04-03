import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { created, badRequest, serverError } from "@/lib/api";
import { z } from "zod";

const RegisterSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  otp_id: z.string().min(1),
  mobile_number: z.string().optional(),
  bin: z.string().optional(),
  ident_no: z.string().optional(),
  applicant_type: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest("name, email, password, and otp_id are required");
    }

    const { name, email, password, otp_id, ...rest } = parsed.data;

    // Check OTP verified
    const otp = await db.otp.findUnique({ where: { id: otp_id } });
    if (!otp || otp.status !== "verified" || otp.email !== email) {
      return badRequest("OTP not verified. Please complete OTP verification first.");
    }

    // Check no duplicate email
    const exists = await db.registration.findFirst({ where: { email } });
    if (exists) return badRequest("An account with this email already exists");

    // Get applicant role
    const role = await db.role.findUnique({ where: { code: "R005" } });
    if (!role) return badRequest("Applicant role not configured");

    const hash = await bcrypt.hash(password, 12);
    const userId = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "") +
      "_" + Date.now().toString(36);

    const login = await db.login.create({
      data: {
        userId,
        password: hash,
        status: "active",
        roleId: role.id,
        createdBy: "self-register",
        registration: {
          create: {
            name,
            email,
            mobileNumber: rest.mobile_number,
            bin: rest.bin,
            identNo: rest.ident_no,
            applicantType: rest.applicant_type ?? "APPLICANT",
            status: "active",
            createdBy: "self-register",
          },
        },
      },
      include: { registration: true },
    });

    // Invalidate OTP
    await db.otp.update({
      where: { id: otp_id },
      data: { status: "expired" },
    });

    await db.activityLog.create({
      data: {
        description: `New applicant registered: ${email}`,
        referenceId: login.id,
        referenceName: "registration",
        createdBy: userId,
      },
    });

    return created(
      { user_id: login.userId, name, email },
      "Registration successful. You can now sign in."
    );
  } catch (err) {
    console.error("[POST /api/v1/registration]", err);
    return serverError();
  }
}
