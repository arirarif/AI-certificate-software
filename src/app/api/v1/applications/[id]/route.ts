import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, forbidden, serverError } from "@/lib/api";
import { z } from "zod";

const UpdateSchema = z.object({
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
  documents: z.array(z.any()).optional(),
});

type Params = { params: Promise<{ id: string }> };

// GET — single application detail
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003", "R004", "R005"]);
    if ("status" in session) return session;

    const { id } = await params;

    const application = await db.application.findUnique({
      where: { id },
      include: {
        history: { orderBy: { changedOn: "asc" } },
        hearings: { orderBy: { createdOn: "desc" } },
        ruling: true,
        office: { select: { name: true, code: true } },
      },
    });

    if (!application) return notFound("Application not found");

    // Applicants can only see their own
    if (session.roleCode === "R005" && application.loginId !== session.sub) {
      return forbidden("Access denied");
    }

    return ok(application);
  } catch (err) {
    console.error("[GET /api/v1/applications/[id]]", err);
    return serverError();
  }
}

// PATCH — update draft application
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R005"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({ where: { id } });
    if (!app) return notFound("Application not found");
    if (app.loginId !== session.sub) return forbidden("Access denied");
    if (app.status !== "Draft") return badRequest("Only Draft applications can be edited");

    const body = await req.json().catch(() => null);
    const parsed = UpdateSchema.safeParse(body ?? {});
    if (!parsed.success) return badRequest("Invalid update data");

    const updated = await db.application.update({
      where: { id },
      data: { ...parsed.data, editedOn: new Date(), editedBy: session.userId },
    });

    return ok({ id: updated.id }, "Application updated");
  } catch (err) {
    console.error("[PATCH /api/v1/applications/[id]]", err);
    return serverError();
  }
}
