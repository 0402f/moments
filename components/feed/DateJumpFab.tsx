"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Loader2 } from "lucide-react";
import { buildDateTree, type DayCount } from "@/lib/feedDate";

type Props = {
  onJump: (date: string) => Promise<void> | void;
  jumping: boolean;
};

export default function DateJumpFab({ onJump, jumping }: Props) {
  const [open, setOpen] = useState(false);
  const [dates, setDates] = useState<DayCount[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeYear, setActiveYear] = useState<number | null>(null);
  const [activeMonth, setActiveMonth] = useState<string | null>(null);

  const tree = useMemo(() => (dates ? buildDateTree(dates) : []), [dates]);

  useEffect(() => {
    if (!open || dates) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/posts/dates");
        if (!res.ok) throw new Error("load failed");
        const data = await res.json();
        if (cancelled) return;
        const list: DayCount[] = data.dates || [];
        setDates(list);
        if (list[0]) {
          const [y, m] = list[0].date.split("-").map(Number);
          setActiveYear(y);
          setActiveMonth(`${y}-${String(m).padStart(2, "0")}`);
        }
      } catch {
        if (!cancelled) setError("日期加载失败");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, dates]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function pickMonth(year: number, month: number, newestDate: string) {
    setActiveYear(year);
    setActiveMonth(`${year}-${String(month).padStart(2, "0")}`);
    await onJump(newestDate);
    setOpen(false);
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          aria-label="按日期跳转"
          aria-expanded={false}
          onClick={() => setOpen(true)}
          className="date-jump-fab fab-glass fixed bottom-6 left-4 z-30 h-12 w-12 md:bottom-8 md:left-8"
        >
          <CalendarDays size={20} className="drop-shadow" />
        </button>
      )}

      {open && (
        <div className="date-jump-layer fixed inset-0 z-40">
          {/* 全屏遮罩先盖住底层，避免侧栏动画/合成时透出叠影 */}
          <button
            type="button"
            aria-label="关闭日期栏"
            className="date-jump-mask absolute inset-0"
            onClick={() => setOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="选择年月"
            className="date-jump-rail absolute inset-y-0 left-0 flex w-[28%] min-w-[5.5rem] max-w-[7.5rem] flex-col"
          >
            <div className="date-jump-rail-scroll flex-1 overflow-y-auto overscroll-contain py-6">
              {loading && (
                <div className="flex flex-col items-center gap-2 px-2 py-20 text-[var(--muted)]">
                  <Loader2 size={18} className="animate-spin" />
                  <span className="text-[11px]">加载中</span>
                </div>
              )}
              {error && (
                <div className="px-2 py-20 text-center text-[11px] text-[var(--muted)]">
                  {error}
                </div>
              )}
              {!loading && !error && tree.length === 0 && (
                <div className="px-2 py-20 text-center text-[11px] text-[var(--muted)]">
                  暂无日期
                </div>
              )}
              {!loading &&
                !error &&
                tree.map((year) => {
                  const yearActive = activeYear === year.year;
                  return (
                    <div key={year.year} className="date-jump-year-block mb-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveYear(year.year);
                          const first = year.months[0]?.days[0]?.date;
                          if (first) {
                            const m = year.months[0].month;
                            void pickMonth(year.year, m, first);
                          }
                        }}
                        disabled={jumping}
                        className={`date-jump-year w-full px-1 py-3 text-center text-[15px] font-semibold tracking-wide ${
                          yearActive
                            ? "text-[var(--brand)]"
                            : "text-[var(--text)]"
                        }`}
                      >
                        {year.year} 年
                      </button>
                      <div className="flex flex-col">
                        {year.months.map((month) => {
                          const key = `${year.year}-${String(month.month).padStart(2, "0")}`;
                          const monthActive = activeMonth === key;
                          const newest = month.days[0]?.date;
                          return (
                            <button
                              key={key}
                              type="button"
                              disabled={jumping || !newest}
                              onClick={() =>
                                newest &&
                                void pickMonth(year.year, month.month, newest)
                              }
                              className={`date-jump-month w-full px-1 py-3.5 text-center text-[15px] disabled:opacity-50 ${
                                monthActive
                                  ? "font-semibold text-[var(--brand)]"
                                  : "font-normal text-[var(--text)]"
                              }`}
                            >
                              {month.month} 月
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
