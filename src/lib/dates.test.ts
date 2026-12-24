import { describe, expect, it } from 'vitest';
import {
  addDays,
  addYears,
  dateOfDay,
  dayCount,
  diffDays,
  formatDotted,
  formatFull,
  formatMonthDay,
  isDateString,
  isTimeZone,
  todayIn,
  weekday,
} from './dates';

describe('isDateString', () => {
  it('실제로 있는 날짜만 받는다', () => {
    expect(isDateString('2026-12-25')).toBe(true);
    expect(isDateString('2028-02-29')).toBe(true);
    expect(isDateString('2027-02-29')).toBe(false);
    expect(isDateString('2026-13-01')).toBe(false);
    expect(isDateString('2026-1-1')).toBe(false);
    expect(isDateString(20261225)).toBe(false);
    expect(isDateString(null)).toBe(false);
  });
});

describe('날짜 계산', () => {
  it('해와 달을 넘겨 더한다', () => {
    expect(addDays('2026-12-25', 7)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('두 날짜의 차이와 일수를 센다', () => {
    expect(diffDays('2026-12-14', '2026-12-25')).toBe(11);
    expect(diffDays('2026-12-25', '2026-12-14')).toBe(-11);
    expect(dayCount('2026-12-14', '2026-12-25')).toBe(12);
    expect(dayCount('2026-12-25', '2026-12-25')).toBe(1);
  });

  it('칸 번호를 날짜로 바꾼다', () => {
    expect(dateOfDay('2026-12-14', 1)).toBe('2026-12-14');
    expect(dateOfDay('2026-12-14', 12)).toBe('2026-12-25');
  });

  it('1년 뒤를 구하고 2월 29일은 28일로 맞춘다', () => {
    expect(addYears('2026-12-25', 1)).toBe('2027-12-25');
    expect(addYears('2028-02-29', 1)).toBe('2029-02-28');
  });
});

describe('시간대', () => {
  it('시간대 이름을 가려낸다', () => {
    expect(isTimeZone('Asia/Seoul')).toBe(true);
    expect(isTimeZone('America/New_York')).toBe(true);
    expect(isTimeZone('Seoul')).toBe(false);
    expect(isTimeZone('')).toBe(false);
    expect(isTimeZone(null)).toBe(false);
  });

  it('같은 시각이 시간대에 따라 다른 날짜가 된다', () => {
    // 한국 시간 12월 25일 0시 30분
    const now = new Date('2026-12-24T15:30:00Z');
    expect(todayIn('Asia/Seoul', now)).toBe('2026-12-25');
    expect(todayIn('UTC', now)).toBe('2026-12-24');
    expect(todayIn('America/Los_Angeles', now)).toBe('2026-12-24');
  });
});

describe('표기', () => {
  it('한국어 날짜로 적는다', () => {
    expect(formatFull('2027-12-05')).toBe('2027년 12월 5일');
    expect(formatMonthDay('2026-12-14')).toBe('12월 14일');
    expect(formatDotted('2027-01-01')).toBe('2027.01.01');
    expect(weekday('2026-12-25')).toBe('금');
  });
});
