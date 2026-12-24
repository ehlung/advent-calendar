// 날짜 계산. 날짜는 시각이 없는 YYYY-MM-DD 글자로 다룬다.
// 브라우저와 서버가 이 파일을 같이 쓴다.
import type { DateString } from '@/types/mail';

const DAY_MS = 24 * 60 * 60 * 1000;

export function isDateString(value: unknown): value is DateString {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function toUtc(date: DateString): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms: number): DateString {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: DateString, days: number): DateString {
  return fromUtc(toUtc(date) + days * DAY_MS);
}

/** to가 from보다 며칠 뒤인지. 같은 날이면 0 */
export function diffDays(from: DateString, to: DateString): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/** 시작일과 종료일을 모두 포함한 일수 */
export function dayCount(start: DateString, end: DateString): number {
  return diffDays(start, end) + 1;
}

/** 캘린더의 n번째 칸(1부터)의 날짜 */
export function dateOfDay(start: DateString, index: number): DateString {
  return addDays(start, index - 1);
}

/** 같은 날짜의 n년 뒤. 2월 29일은 2월 28일로 맞춘다 */
export function addYears(date: DateString, years: number): DateString {
  const [y, m, d] = date.split('-').map(Number);
  const moved = new Date(Date.UTC(y + years, m - 1, d));
  if (moved.getUTCMonth() !== m - 1) moved.setUTCDate(0);
  return moved.toISOString().slice(0, 10);
}

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** 어떤 시각이 그 시간대에서 며칠인지 */
export function todayIn(timezone: string, now: Date = new Date()): DateString {
  // en-CA는 날짜를 YYYY-MM-DD로 적는다
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function parts(date: DateString): { year: number; month: number; day: number } {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
}

/** "2027년 12월 25일" */
export function formatFull(date: DateString): string {
  const { year, month, day } = parts(date);
  return `${year}년 ${month}월 ${day}일`;
}

/** "12월 25일" */
export function formatMonthDay(date: DateString): string {
  const { month, day } = parts(date);
  return `${month}월 ${day}일`;
}

/** "2026.12.25" */
export function formatDotted(date: DateString): string {
  const { year, month, day } = parts(date);
  return `${year}.${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function weekday(date: DateString): string {
  return WEEKDAYS[new Date(toUtc(date)).getUTCDay()];
}
