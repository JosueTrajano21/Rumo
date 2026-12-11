export function toYmd(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysYmd(baseYmd: string, days: number): string {
  const [y, m, d] = baseYmd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toYmd(dt);
}

export function formatBrDate(ymdOrIso: string): string {
  if (!ymdOrIso) return "—";
  const ymd = ymdOrIso.slice(0, 10);
  const [y, m, d] = ymd.split("-");
  if (!y || !m || !d) return ymdOrIso;
  return `${d}/${m}/${y}`;
}

export function formatBrShortDate(ymd: string): string {
  const [, m, d] = ymd.slice(0, 10).split("-");
  return `${d}/${m}`;
}

export function formatMinutesToHours(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export function formatSecondsClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}

export function getLastNDaysYmd(days: number): string[] {
  const today = toYmd();
  const arr: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    arr.push(addDaysYmd(today, -i));
  }
  return arr;
}

export function getWeekdayShortPt(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const names = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  return names[dt.getDay()];
}

export function isWithinLastDays(ymdOrIso: string, days: number): boolean {
  const ymd = ymdOrIso.slice(0, 10);
  const start = addDaysYmd(toYmd(), -(days - 1));
  return ymd >= start;
}
