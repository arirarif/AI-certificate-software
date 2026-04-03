import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, notFound, serverError } from "@/lib/api";
import { z } from "zod";

// GET /api/v1/admin/calendar/[yearId]/days
// Get all days for a calendar year, optionally filtered by month
export async function GET(req: NextRequest, { params }: { params: Promise<{ yearId: string }> }) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { yearId } = await params;
    const { searchParams } = req.nextUrl;
    const month = parseInt(searchParams.get("month") ?? "0"); // 1-12, 0 = all

    const calendarYear = await db.calendarYear.findUnique({
      where: { id: yearId },
      select: { id: true, year: true, weekendDays: true },
    });
    if (!calendarYear) return notFound("Calendar year not found");

    const whereDate = month >= 1 && month <= 12
      ? {
          date: {
            gte: new Date(calendarYear.year, month - 1, 1),
            lt: new Date(calendarYear.year, month, 1),
          },
        }
      : {};

    const days = await db.calendar.findMany({
      where: { calendarYearId: yearId, ...whereDate },
      orderBy: { date: "asc" },
      select: { id: true, date: true, isHoliday: true, holidayName: true, isWeekend: true, isWorkingDay: true },
    });

    return ok({ calendarYear, days });
  } catch (e) {
    console.error("[GET /api/v1/admin/calendar/[yearId]/days]", e);
    return serverError();
  }
}

const UpdateDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  isHoliday: z.boolean().optional(),
  holidayName: z.string().optional().nullable(),
  isWorkingDay: z.boolean().optional(),
});

// PATCH /api/v1/admin/calendar/[yearId]/days
// Update a single day (toggle holiday or working day status)
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ yearId: string }> }) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const { yearId } = await params;

    const calendarYear = await db.calendarYear.findUnique({ where: { id: yearId } });
    if (!calendarYear) return notFound("Calendar year not found");

    const body = await req.json().catch(() => null);
    const parsed = UpdateDaySchema.safeParse(body);
    if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");

    const { date, isHoliday, holidayName, isWorkingDay } = parsed.data;

    const day = await db.calendar.findFirst({
      where: { calendarYearId: yearId, date: new Date(date) },
    });
    if (!day) return notFound("Day not found in calendar");

    const newIsHoliday = isHoliday !== undefined ? isHoliday : day.isHoliday;
    const newIsWorkingDay = isWorkingDay !== undefined ? isWorkingDay : (!newIsHoliday && !day.isWeekend);

    const updated = await db.calendar.update({
      where: { id: day.id },
      data: {
        isHoliday: newIsHoliday,
        holidayName: holidayName !== undefined ? holidayName : (newIsHoliday ? day.holidayName : null),
        isWorkingDay: newIsWorkingDay,
      },
      select: { id: true, date: true, isHoliday: true, holidayName: true, isWeekend: true, isWorkingDay: true },
    });

    return ok(updated, "Day updated");
  } catch (e) {
    console.error("[PATCH /api/v1/admin/calendar/[yearId]/days]", e);
    return serverError();
  }
}
