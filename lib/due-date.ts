// 마감일 계산 (GLOSSARY.md "마감"). 날짜는 모두 한국 시간 기준의 "YYYY-MM-DD" 문자열이다.

/** 임박 프로젝트: 마감까지 이만큼 이하로 남았거나 지났으면 임박이다. */
export const IMMINENT_DAYS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;
const SEOUL_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 그 시각의 한국 날짜 (YYYY-MM-DD) */
export function seoulDate(now: Date): string {
  return SEOUL_DATE.format(now);
}

function toUtcMs(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** YYYY-MM-DD 형식이면서 실제로 있는 날짜인가 (2026-02-30은 아님) */
export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return new Date(toUtcMs(value)).toISOString().slice(0, 10) === value;
}

/** 날짜에 일수를 더한다 */
export function addDays(date: string, days: number): string {
  return new Date(toUtcMs(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** 마감일까지 남은 일수. 0이면 D-day, 음수면 마감이 지났다. */
export function daysUntil(today: string, dueDate: string): number {
  return Math.round((toUtcMs(dueDate) - toUtcMs(today)) / DAY_MS);
}

/** 남은 일수 문구: D-5, D-day, 마감 지남 */
export function dueLabel(daysLeft: number): string {
  return daysLeft < 0 ? "마감 지남" : daysLeft === 0 ? "D-day" : `D-${daysLeft}`;
}

/** 그 날짜의 요일 번호 (0 = 일요일) */
export function weekdayOf(date: string): number {
  return new Date(toUtcMs(date)).getUTCDay();
}

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 마감일 표시: "2026-12-08" → "12월 8일 (화)" */
export function formatDueDate(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${m}월 ${d}일 (${WEEKDAYS[new Date(toUtcMs(date)).getUTCDay()]})`;
}
