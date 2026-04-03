import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth, ok, badRequest, serverError } from "@/lib/api";
import { z } from "zod";

const QuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth(req);
    if ("status" in session) return session;

    const { searchParams } = new URL(req.url);
    const parsed = QuerySchema.safeParse({
      page: searchParams.get("page") ?? 1,
      limit: searchParams.get("limit") ?? 10,
    });
    if (!parsed.success) return badRequest("Invalid pagination params");

    const { page, limit } = parsed.data;
    const skip = (page - 1) * limit;

    const [notifications, total] = await db.$transaction([
      db.notification.findMany({
        where: { loginId: session.sub },
        orderBy: { createdOn: "desc" },
        skip,
        take: limit,
      }),
      db.notification.count({ where: { loginId: session.sub } }),
    ]);

    return ok({
      notifications,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error("[GET /api/v1/users/notifications]", err);
    return serverError();
  }
}
