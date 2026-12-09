// 说说流日期工具: 统一用 Asia/Shanghai 自然日

const TZ = "Asia/Shanghai";

/** Date -> YYYY-MM-DD (上海时区) */
export function dayKeyShanghai(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** YYYY-MM-DD (上海日) -> [start, end) UTC Date */
export function shanghaiDayRange(dateStr: string): { start: Date; end: Date } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error("invalid date");
  }
  const start = new Date(`${dateStr}T00:00:00+08:00`);
  const end = new Date(start.getTime() + 24 * 3600 * 1000);
  return { start, end };
}

/** 分组标题: 今天 / 昨天 / M月D日 / YYYY年M月D日 */
export function dayLabelShanghai(dateStr: string, now = new Date()): string {
  const today = dayKeyShanghai(now);
  const yest = dayKeyShanghai(new Date(now.getTime() - 24 * 3600 * 1000));
  if (dateStr === today) return "今天";
  if (dateStr === yest) return "昨天";

  const [y, m, d] = dateStr.split("-").map(Number);
  const thisYear = Number(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
      year: "numeric",
    }).format(now)
  );
  if (y === thisYear) return `${m}月${d}日`;
  return `${y}年${m}月${d}日`;
}

export type DayCount = { date: string; count: number };

export type FeedPost = {
  id: string;
  content: string;
  type: string;
  location: string | null;
  weather: string | null;
  createdAt: string;
  author?: { id: string; name: string | null; avatar: string | null } | null;
  media?: any[];
  _count?: { likes: number; comments: number };
};

export function groupPostsByDay(posts: FeedPost[]): { date: string; posts: FeedPost[] }[] {
  const map = new Map<string, FeedPost[]>();
  for (const p of posts) {
    const key = dayKeyShanghai(p.createdAt);
    const list = map.get(key) || [];
    list.push(p);
    map.set(key, list);
  }
  return Array.from(map.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, list]) => ({
      date,
      posts: list.sort(
        (x, y) =>
          new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime()
      ),
    }));
}

export function buildDateTree(dates: DayCount[]) {
  type Day = { date: string; count: number; day: number };
  type Month = { month: number; label: string; count: number; days: Day[] };
  type Year = { year: number; count: number; months: Month[] };

  const years = new Map<number, Year>();
  for (const row of dates) {
    const [ys, ms, ds] = row.date.split("-").map(Number);
    let year = years.get(ys);
    if (!year) {
      year = { year: ys, count: 0, months: [] };
      years.set(ys, year);
    }
    year.count += row.count;
    let month = year.months.find((m) => m.month === ms);
    if (!month) {
      month = { month: ms, label: `${ms}月`, count: 0, days: [] };
      year.months.push(month);
    }
    month.count += row.count;
    month.days.push({ date: row.date, count: row.count, day: ds });
  }

  return Array.from(years.values())
    .sort((a, b) => b.year - a.year)
    .map((y) => ({
      ...y,
      months: y.months
        .sort((a, b) => b.month - a.month)
        .map((m) => ({
          ...m,
          days: m.days.sort((a, b) => b.day - a.day),
        })),
    }));
}
