// 저장하기 전에 검사하는 규칙과 칸의 상태 계산.
// 브라우저는 단추를 켜고 끄는 데, 서버는 저장을 받을지 정하는 데 쓴다.
import type {
  CardInput,
  CreateCalendarInput,
  DateString,
  DayState,
  GiftInput,
  PhotoInput,
  Result,
  Song,
  Theme,
} from '@/types/mail';
import { addDays, dayCount, diffDays, isDateString, isTimeZone } from './dates';
import { LIMITS, byteLength, countChars, normalizeText } from './text';

export const THEMES: readonly Theme[] = ['christmas', 'sheep-2027'];

export function isTheme(value: unknown): value is Theme {
  return THEMES.includes(value as Theme);
}

/** 받는 사람에게 보이는 칸의 상태 */
export function dayState(date: DateString, today: DateString, hasCard: boolean): DayState {
  if (diffDays(date, today) < 0) return 'locked';
  return hasCard ? 'open' : 'preparing';
}

/** 마지막 선물의 상태. 넣지 않았으면 띠가 아예 없다 */
export function giftState(endDate: DateString, today: DateString, hasGift: boolean): 'none' | 'locked' | 'open' {
  if (!hasGift) return 'none';
  return diffDays(endDate, today) < 0 ? 'locked' : 'open';
}

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

export function validateCalendar(input: unknown, today: DateString): Result<CreateCalendarInput> {
  const v = (input ?? {}) as Record<string, unknown>;
  if (!isTheme(v.theme)) return fail('테마를 골라 주세요.');
  if (!isTimeZone(v.timezone)) return fail('기준 시간대를 확인해 주세요.');
  if (!isDateString(v.startDate) || !isDateString(v.endDate)) return fail('시작일과 종료일을 정해 주세요.');
  if (diffDays(v.startDate, v.endDate) < 0) return fail('종료일이 시작일보다 앞이에요.');
  if (dayCount(v.startDate, v.endDate) > LIMITS.days) return fail(`기간은 ${LIMITS.days}일까지 정할 수 있어요.`);
  if (diffDays(today, v.endDate) < 0) return fail('종료일은 오늘이거나 그 뒤여야 해요.');
  if (diffDays(today, v.startDate) > 366) return fail('시작일은 1년 안으로 정해 주세요.');
  return { ok: true, value: { theme: v.theme, timezone: v.timezone, startDate: v.startDate, endDate: v.endDate } };
}

function cleanPhotos(value: unknown): PhotoInput[] | null {
  if (!Array.isArray(value) || value.length > LIMITS.photos) return null;
  const photos: PhotoInput[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const p = (item ?? {}) as Record<string, unknown>;
    if (typeof p.key !== 'string' || !/^[A-Za-z0-9_-]{22}\.jpg$/.test(p.key)) return null;
    if (seen.has(p.key)) return null;
    seen.add(p.key);
    const width = Number(p.width);
    const height = Number(p.height);
    if (!Number.isInteger(width) || !Number.isInteger(height)) return null;
    if (width < 1 || height < 1 || width > 10000 || height > 10000) return null;
    photos.push({ key: p.key, width, height });
  }
  return photos;
}

function isHttpsHost(value: unknown, allow: (host: string) => boolean): value is string {
  if (typeof value !== 'string' || value.length > 2000) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && allow(url.hostname);
  } catch {
    return false;
  }
}

/** 미리듣기 주소는 Apple의 음원 서버만 받는다. 아무 주소나 받으면 받는 사람 기기에서 그 주소가 재생된다 */
function cleanSong(value: unknown): Song | null {
  const s = (value ?? {}) as Record<string, unknown>;
  const trackId = Number(s.trackId);
  if (!Number.isSafeInteger(trackId) || trackId < 1) return null;
  if (typeof s.title !== 'string' || typeof s.artist !== 'string') return null;
  const title = s.title.trim();
  const artist = s.artist.trim();
  if (!title || !artist || title.length > 300 || artist.length > 300) return null;
  if (!isHttpsHost(s.previewUrl, (h) => h.endsWith('.itunes.apple.com') || h.endsWith('.mzstatic.com'))) return null;
  let storeUrl: string | null = null;
  if (s.storeUrl != null) {
    if (!isHttpsHost(s.storeUrl, (h) => h === 'music.apple.com' || h === 'itunes.apple.com')) return null;
    storeUrl = s.storeUrl;
  }
  return { trackId, title, artist, previewUrl: s.previewUrl, storeUrl };
}

function checkLetter(letter: string, max: number): string | null {
  if (countChars(letter) > max) return `편지는 ${max}자까지 쓸 수 있어요.`;
  if (byteLength(letter) > LIMITS.letterBytes) return '편지에 넣을 수 없는 글자가 있어요.';
  return null;
}

/**
 * 하루 칸과 일회성 엽서. 제목, 편지, 사진 한 장 이상, 노래가 모두 있어야 한다.
 * single이면 편지가 1000자까지이고 엽서에 적을 날짜가 있어야 한다.
 */
export function validateCard(input: unknown, single: boolean): Result<CardInput & { song: Song }> {
  const v = (input ?? {}) as Record<string, unknown>;
  if (typeof v.title !== 'string' || typeof v.letter !== 'string') return fail('제목과 편지를 적어 주세요.');
  const title = normalizeText(v.title).replace(/\n/g, ' ').trim();
  const letter = normalizeText(v.letter).trim();
  if (!title) return fail('제목을 적어 주세요.');
  if (countChars(title) > LIMITS.title) return fail(`제목은 ${LIMITS.title}자까지 쓸 수 있어요.`);
  if (byteLength(title) > LIMITS.titleBytes) return fail('제목에 넣을 수 없는 글자가 있어요.');
  if (!letter) return fail('편지를 적어 주세요.');
  const letterError = checkLetter(letter, single ? LIMITS.longLetter : LIMITS.dayLetter);
  if (letterError) return fail(letterError);
  const photos = cleanPhotos(v.photos);
  if (!photos) return fail('사진을 확인해 주세요.');
  if (photos.length === 0) return fail('사진을 한 장 이상 넣어 주세요.');
  const song = cleanSong(v.song);
  if (!song) return fail('노래를 골라 주세요.');
  let cardDate: DateString | null = null;
  if (single) {
    if (!isDateString(v.cardDate)) return fail('엽서에 적을 날짜를 정해 주세요.');
    const year = Number(v.cardDate.slice(0, 4));
    if (year < 1900 || year > 2100) return fail('엽서에 적을 날짜를 확인해 주세요.');
    cardDate = v.cardDate;
  }
  return { ok: true, value: { title, letter, photos, song, cardDate } };
}

/** 마지막 선물. 사진이나 편지 가운데 하나만 있어도 된다. 둘 다 비면 선물을 뺀다는 뜻이다 */
export function validateGift(input: unknown): Result<GiftInput> {
  const v = (input ?? {}) as Record<string, unknown>;
  if (typeof v.letter !== 'string') return fail('편지를 확인해 주세요.');
  const letter = normalizeText(v.letter).trim();
  const letterError = checkLetter(letter, LIMITS.longLetter);
  if (letterError) return fail(letterError);
  const photos = cleanPhotos(v.photos);
  if (!photos) return fail('사진을 확인해 주세요.');
  return { ok: true, value: { letter, photos } };
}

/** 캘린더의 칸마다의 날짜. 시작일부터 종료일까지 */
export function calendarDays(startDate: DateString, endDate: DateString): DateString[] {
  const count = dayCount(startDate, endDate);
  return Array.from({ length: count }, (_, i) => addDays(startDate, i));
}
