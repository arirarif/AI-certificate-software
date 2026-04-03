import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, serverError, created } from "@/lib/api";
import { z } from "zod";

const AppSchema = z.object({
  // Applicant info
  applicantType: z.string().optional(),
  firmCompanyPersonAddress: z.string().optional(),
  contactPersonName: z.string().optional(),
  designation: z.string().optional(),
  mobile: z.string().optional(),
  telephone: z.string().optional(),
  faxNo: z.string().optional(),
  bin: z.string().optional(),
  identNo: z.string().optional(),
  companyName: z.string().optional(),
  // Product info
  productName: z.string().optional(),
  productBrandModelNo: z.string().optional(),
  productCountryOfOrigin: z.string().optional(),
  productArtPartNo: z.string().optional(),
  productManufacturer: z.string().optional(),
  productUsage: z.string().optional(),
  productForm: z.string().optional(),
  productComposition: z.string().optional(),
  productTechnicalCharacteristics: z.string().optional(),
  productPackagingDetails: z.string().optional(),
  hsCodeProposedByApplicant: z.string().optional(),
  customsStation: z.string().optional(),
  importExport: z.enum(["Import", "Export"]).optional(),
  category: z.string().optional(),
  // Documents stored as JSON array of { name, path, size }
  documents: z.array(z.any()).optional(),
});

// GET — list own applications (applicant) or all (staff)
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003", "R004", "R005"]);
    if ("status" in session) return session;

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 10)));
    const status = searchParams.get("status") ?? undefined;
    const skip = (page - 1) * limit;

    // Applicants only see their own; staff see by queue param
    const isApplicant = session.roleCode === "R005";
    const loginId = session.sub;

    const where = {
      ...(isApplicant ? { loginId } : {}),
      ...(status ? { status } : {}),
    };

    const [applications, total] = await db.$transaction([
      db.application.findMany({
        where,
        orderBy: { createdOn: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          referenceNo: true,
          category: true,
          productName: true,
          companyName: true,
          status: true,
          submittedOn: true,
          createdOn: true,
          importExport: true,
        },
      }),
      db.application.count({ where }),
    ]);

    return ok({
      applications,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error("[GET /api/v1/applications]", err);
    return serverError();
  }
}

// POST — create / save as draft
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R005"]);
    if ("status" in session) return session;

    const body = await req.json().catch(() => null);
    const parsed = AppSchema.safeParse(body ?? {});
    if (!parsed.success) return badRequest("Invalid application data");

    const registration = await db.registration.findFirst({
      where: { loginId: session.sub },
    });
    if (!registration) return badRequest("Registration not found");

    const application = await db.application.create({
      data: {
        ...parsed.data,
        documents: parsed.data.documents ?? [],
        status: "Draft",
        loginId: session.sub,
        registrationId: registration.id,
        createdBy: session.userId,
        createdOn: new Date(),
      },
    });

    await db.activityLog.create({
      data: {
        description: "Application saved as Draft",
        referenceId: application.id,
        referenceName: "application",
        createdBy: session.userId,
      },
    });

    return created({ id: application.id }, "Application saved as draft");
  } catch (err) {
    console.error("[POST /api/v1/applications]", err);
    return serverError();
  }
}
