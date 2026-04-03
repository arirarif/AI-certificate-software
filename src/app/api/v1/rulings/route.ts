import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, ok, serverError } from "@/lib/api";

// GET /api/v1/rulings
// Public: list all active/approved rulings (no auth required for public browsing)
// Authenticated users get the same data
// Query params: ?page=1&limit=20&q=search_term&hsCode=xxxx
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") ?? "20")));
    const q = searchParams.get("q")?.trim() ?? "";
    const hsCode = searchParams.get("hsCode")?.trim() ?? "";
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { status: "active" };

    const andClauses: object[] = [];

    if (q) {
      andClauses.push({
        OR: [
          { rulingNo: { contains: q, mode: "insensitive" } },
          { decisionText: { contains: q, mode: "insensitive" } },
          { application: { referenceNo: { contains: q, mode: "insensitive" } } },
        ],
      });
    }

    if (hsCode) {
      andClauses.push({ hsCode: { contains: hsCode, mode: "insensitive" } });
    }

    if (andClauses.length > 0) {
      where.AND = andClauses;
    }

    const [total, rulings] = await Promise.all([
      db.ruling.count({ where }),
      db.ruling.findMany({
        where,
        orderBy: { decisionDate: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          rulingNo: true,
          hsCode: true,
          decisionText: true,
          conditions: true,
          decisionDate: true,
          issuedBy: true,
          createdOn: true,
          application: {
            select: {
              id: true,
              referenceNo: true,
              contactPersonName: true,
              productName: true,
              importExport: true,
              approvedOn: true,
            },
          },
        },
      }),
    ]);

    return ok({
      rulings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (e) {
    console.error("[GET /api/v1/rulings]", e);
    return serverError();
  }
}
