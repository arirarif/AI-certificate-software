import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole, ok, badRequest, serverError, created } from "@/lib/api";
import { z } from "zod";
import type { Prisma } from "@prisma/client";

// GET /api/v1/admin/calendar
// List all calendar years with summary
export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const years = await db.calendarYear.findMany({
      orderBy: { year: "desc" },
      select: {
        id: true,
        year: true,
        weekendDays: true,
        holidays: true,
        createdOn: true,
        _count: { select: { calendarDays: true } },
      },
    });

    // Count holidays and working days per year
    const summaries = await Promise.all(
      years.map(async (y) => {
        const [holidayCount, workingDayCount] = await Promise.all([
          db.calendar.count({ where: { calendarYearId: y.id, isHoliday: true } }),
          db.calendar.count({ where: { calendarYearId: y.id, isWorkingDay: true } }),
        ]);
        return { ...y, holidayCount, workingDayCount };
      })
    );

    return ok({ years: summaries });
  } catch (e) {
    console.error("[GET /api/v1/admin/calendar]", e);
    return serverError();
  }
}

const CreateYearSchema = z.object({
  year: z.number().int().min(2020).max(2100),
  weekendDays: z.array(z.number().int().min(0).max(6)).min(1).max(2),
  // Additional holidays to mark (array of "YYYY-MM-DD")
  holidays: z.array(z.string()).default([]),
});

// POST /api/v1/admin/calendar
// Create a calendar year and generate all 365/366 day records
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(req, ["R001", "R002"]);
    if ("status" in session) return session;

    const body = await req.json().catch(() => null);
    const parsed = CreateYearSchema.safeParse(body);
    if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Invalid input");

    const { year, weekendDays, holidays } = parsed.data;

    const existing = await db.calendarYear.findUnique({ where: { year } });
    if (existing) return badRequest(`Calendar year ${year} already exists`);

    const holidaySet = new Set(holidays);

    // Generate all days in the year
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    const days = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dayOfWeek = d.getDay(); // 0=Sun, 6=Sat
      const isWeekend = weekendDays.includes(dayOfWeek);
      const dateStr = d.toISOString().split("T")[0]; // YYYY-MM-DD
      const isHoliday = holidaySet.has(dateStr);
      days.push({
        date: new Date(dateStr),
        isWeekend,
        isHoliday,
        isWorkingDay: !isWeekend && !isHoliday,
        holidayName: null as string | null,
      });
    }

    const calendarYear = await db.calendarYear.create({
      data: {
        year,
        weekendDays: weekendDays as Prisma.JsonArray,
        holidays: holidays as Prisma.JsonArray,
        createdBy: session.userId,
        calendarDays: {
          createMany: { data: days },
        },
      },
      select: { id: true, year: true, _count: { select: { calendarDays: true } } },
    });

    await db.activityLog.create({
      data: {
        description: `Calendar year ${year} created by ${session.userId}`,
        referenceId: calendarYear.id,
        referenceName: "calendar_year",
        createdBy: session.userId,
      },
    });

    return created(calendarYear, `Calendar year ${year} created with ${days.length} days`);
  } catch (e) {
    console.error("[POST /api/v1/admin/calendar]", e);
    return serverError();
  }
}
