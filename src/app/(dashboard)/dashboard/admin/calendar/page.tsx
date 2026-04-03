"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useRouter } from "next/navigation";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { format, getDaysInMonth, startOfMonth, getDay } from "date-fns";
import { CalendarDays, Plus, RefreshCw, ChevronLeft, ChevronRight, Flag } from "lucide-react";

interface CalendarYear {
  id: string;
  year: number;
  weekendDays: number[];
  holidays: string[];
  createdOn: string;
  holidayCount: number;
  workingDayCount: number;
  _count: { calendarDays: number };
}

interface CalDay {
  id: string;
  date: string;
  isHoliday: boolean;
  holidayName: string | null;
  isWeekend: boolean;
  isWorkingDay: boolean;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKEND_PRESETS = [
  { label: "Fri–Sat", value: [5, 6] },
  { label: "Sat–Sun", value: [0, 6] },
  { label: "Sunday only", value: [0] },
];

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}
function authHeaders() {
  return { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" };
}

// ── Create Year Modal ────────────────────────────────────────────────────────

function CreateYearModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const [year, setYear] = useState(String(new Date().getFullYear() + 1));
  const [weekendPreset, setWeekendPreset] = useState("0");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/calendar", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ year: parseInt(year), weekendDays: WEEKEND_PRESETS[parseInt(weekendPreset)].value }),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.message ?? "Error creating calendar"); return; }
      onCreated();
      onClose();
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen: boolean) => !isOpen && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Create Calendar Year</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 mt-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Year *</label>
            <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} min={2020} max={2100} required />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Weekend Days *</label>
            <select
              value={weekendPreset}
              onChange={(e) => setWeekendPreset(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {WEEKEND_PRESETS.map((p, i) => <option key={i} value={String(i)}>{p.label}</option>)}
            </select>
          </div>
          <p className="text-xs text-muted-foreground">All 365/366 days will be auto-generated. You can mark individual holidays after creation.</p>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? "Creating…" : "Create"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Day Edit Modal ────────────────────────────────────────────────────────────

function DayEditModal({
  day,
  yearId,
  open,
  onClose,
  onUpdated,
}: {
  day: CalDay | null;
  yearId: string;
  open: boolean;
  onClose: () => void;
  onUpdated: (updated: CalDay) => void;
}) {
  const [isHoliday, setIsHoliday] = useState(false);
  const [isWorkingDay, setIsWorkingDay] = useState(true);
  const [holidayName, setHolidayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (day) {
      setIsHoliday(day.isHoliday);
      setIsWorkingDay(day.isWorkingDay);
      setHolidayName(day.holidayName ?? "");
      setErr("");
    }
  }, [day]);

  if (!day) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!day) return;
    setErr("");
    setLoading(true);
    try {
      const dateStr = day.date.split("T")[0];
      const res = await fetch(`/api/v1/admin/calendar/${yearId}/days`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ date: dateStr, isHoliday, holidayName: isHoliday ? holidayName : null, isWorkingDay }),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.message ?? "Error updating day"); return; }
      onUpdated(json.data);
      onClose();
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  const dateObj = new Date(day.date);

  return (
    <Dialog open={open} onOpenChange={(isOpen: boolean) => !isOpen && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Edit Day — {format(dateObj, "EEEE, dd MMMM yyyy")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isWeekend"
              checked={day.isWeekend}
              disabled
              className="h-4 w-4 cursor-not-allowed"
            />
            <label htmlFor="isWeekend" className="text-sm text-muted-foreground">Weekend (auto-generated, cannot change)</label>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isHoliday"
              checked={isHoliday}
              onChange={(e) => {
                setIsHoliday(e.target.checked);
                if (e.target.checked) setIsWorkingDay(false);
                else setIsWorkingDay(!day.isWeekend);
              }}
              className="h-4 w-4"
            />
            <label htmlFor="isHoliday" className="text-sm">Public Holiday</label>
          </div>
          {isHoliday && (
            <div>
              <label className="text-xs font-medium text-muted-foreground">Holiday Name</label>
              <Input value={holidayName} onChange={(e) => setHolidayName(e.target.value)} placeholder="e.g. Eid ul-Fitr" />
            </div>
          )}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isWorkingDay"
              checked={isWorkingDay}
              onChange={(e) => setIsWorkingDay(e.target.checked)}
              disabled={isHoliday || day.isWeekend}
              className="h-4 w-4"
            />
            <label htmlFor="isWorkingDay" className={`text-sm ${(isHoliday || day.isWeekend) ? "text-muted-foreground" : ""}`}>Working Day</label>
          </div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Calendar View ────────────────────────────────────────────────────────────

function CalendarMonthView({
  yearId,
  year,
  month,
  onMonthChange,
}: {
  yearId: string;
  year: number;
  month: number;
  onMonthChange: (m: number) => void;
}) {
  const [days, setDays] = useState<CalDay[]>([]);
  const [loading, setLoading] = useState(false);
  const [editDay, setEditDay] = useState<CalDay | null>(null);

  const fetchDays = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/admin/calendar/${yearId}/days?month=${month}`, { headers: authHeaders() });
      if (res.ok) {
        const { data } = await res.json();
        setDays(data.days ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [yearId, month]);

  useEffect(() => { fetchDays(); }, [fetchDays]);
  useRefreshOnPageShow(fetchDays);

  function handleDayUpdated(updated: CalDay) {
    setDays((prev) => prev.map((d) => d.id === updated.id ? updated : d));
  }

  const dayMap = new Map<string, CalDay>();
  days.forEach((d) => {
    const key = d.date.split("T")[0];
    dayMap.set(key, d);
  });

  // Calendar grid
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = getDaysInMonth(firstDay);
  const startPadding = getDay(startOfMonth(firstDay));
  const cells: (CalDay | null)[] = Array(startPadding).fill(null);
  for (let i = 1; i <= daysInMonth; i++) {
    const key = `${year}-${String(month).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
    cells.push(dayMap.get(key) ?? null);
  }

  return (
    <div className="space-y-3">
      {/* Month nav */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => onMonthChange(month === 1 ? 12 : month - 1)}><ChevronLeft size={16} /></Button>
        <h3 className="font-semibold">{MONTH_NAMES[month - 1]} {year}</h3>
        <Button variant="ghost" size="sm" onClick={() => onMonthChange(month === 12 ? 1 : month + 1)}><ChevronRight size={16} /></Button>
      </div>

      {loading ? (
        <div className="py-8 text-center text-muted-foreground"><RefreshCw size={16} className="animate-spin inline mr-2" />Loading…</div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          {/* Day headers */}
          <div className="grid grid-cols-7 bg-zinc-50 dark:bg-zinc-800">
            {DAY_NAMES.map((d) => (
              <div key={d} className="px-1 py-2 text-center text-xs font-medium text-muted-foreground">{d}</div>
            ))}
          </div>
          {/* Cells */}
          <div className="grid grid-cols-7">
            {cells.map((day, idx) => {
              if (!day) return <div key={`pad-${idx}`} className="min-h-[52px] border-b border-r border-border last:border-r-0 bg-zinc-50/50 dark:bg-zinc-900/50" />;
              const dateNum = new Date(day.date).getDate();
              const bgClass = day.isHoliday
                ? "bg-red-50 dark:bg-red-900/20"
                : day.isWeekend
                ? "bg-amber-50/60 dark:bg-amber-900/10"
                : "bg-white dark:bg-zinc-900";
              return (
                <button
                  key={day.id}
                  onClick={() => setEditDay(day)}
                  className={`min-h-[52px] border-b border-r border-border last:border-r-0 p-1.5 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors ${bgClass}`}
                >
                  <span className={`text-xs font-medium ${day.isHoliday ? "text-red-600" : day.isWeekend ? "text-amber-600" : "text-zinc-700 dark:text-zinc-300"}`}>
                    {dateNum}
                  </span>
                  {day.isHoliday && day.holidayName && (
                    <p className="text-[10px] text-red-500 leading-tight mt-0.5 truncate">{day.holidayName}</p>
                  )}
                  {!day.isWorkingDay && !day.isWeekend && !day.isHoliday && (
                    <Flag size={8} className="text-orange-400 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-white border border-border" />Working day</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-100 dark:bg-amber-900/30" />Weekend</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-red-100 dark:bg-red-900/30" />Holiday</span>
      </div>

      <DayEditModal
        day={editDay}
        yearId={yearId}
        open={!!editDay}
        onClose={() => setEditDay(null)}
        onUpdated={handleDayUpdated}
      />
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function AdminCalendarPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [years, setYears] = useState<CalendarYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedYearId, setSelectedYearId] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);

  useEffect(() => {
    if (session && !["R001", "R002"].includes(session.roleCode)) router.replace("/dashboard");
  }, [session, router]);

  const fetchYears = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/calendar", { headers: authHeaders() });
      if (res.ok) {
        const { data } = await res.json();
        const ys = data.years ?? [];
        setYears(ys);
        // Auto-select current year if available
        const currentYear = new Date().getFullYear();
        const cur = ys.find((y: CalendarYear) => y.year === currentYear);
        if (cur && !selectedYearId) { setSelectedYearId(cur.id); setSelectedYear(cur.year); }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchYears(); }, [fetchYears]);

  function handleSelectYear(y: CalendarYear) {
    setSelectedYearId(y.id);
    setSelectedYear(y.year);
    setMonth(new Date().getFullYear() === y.year ? new Date().getMonth() + 1 : 1);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Calendar Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage working days, weekends, and public holidays</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-1.5"><Plus size={16} /> New Year</Button>
      </div>

      <div className="flex gap-5">
        {/* Year list sidebar */}
        <div className="w-52 shrink-0 space-y-1">
          <p className="text-xs font-medium text-muted-foreground px-1 mb-2">Calendar Years</p>
          {loading ? (
            <div className="text-sm text-muted-foreground px-1"><RefreshCw size={14} className="animate-spin inline mr-1" />Loading…</div>
          ) : years.length === 0 ? (
            <div className="text-sm text-muted-foreground px-1">No years configured</div>
          ) : (
            years.map((y) => (
              <button
                key={y.id}
                onClick={() => handleSelectYear(y)}
                className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                  selectedYearId === y.id
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                <div className="font-semibold">{y.year}</div>
                <div className={`text-xs mt-0.5 ${selectedYearId === y.id ? "text-zinc-400 dark:text-zinc-600" : "text-muted-foreground"}`}>
                  {y.holidayCount} holidays · {y.workingDayCount} working
                </div>
              </button>
            ))
          )}
        </div>

        {/* Calendar view */}
        <div className="flex-1">
          {selectedYearId ? (
            <CalendarMonthView
              yearId={selectedYearId}
              year={selectedYear}
              month={month}
              onMonthChange={setMonth}
            />
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <div className="text-center">
                <CalendarDays size={40} className="mx-auto mb-2 opacity-20" />
                <p className="text-sm">Select a calendar year or create a new one</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <CreateYearModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={fetchYears}
      />
    </div>
  );
}
