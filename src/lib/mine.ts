'use client';

// "이 기기에서 만든 것". 수정용 링크를 잃어버렸을 때를 대비해 이 브라우저(localStorage)에 적어 둔다.
// 서버로는 보내지 않는다. 설명은 docs/04-데이터구조.md의 "수정용 링크 분실 대책"에 있다.
import { useSyncExternalStore } from 'react';
import type { DateString, MailKind, Theme } from '@/types/mail';

export type Mine = {
  editId: string;
  viewId: string;
  kind: MailKind;
  theme: Theme;
  /** 이 브라우저에 처음 적은 날 (YYYY-MM-DD) */
  savedOn: DateString;
  /** 일회성 엽서의 제목 */
  title?: string;
  startDate?: DateString;
  endDate?: DateString;
  /** 캘린더에서 채운 칸 수와 전체 칸 수 */
  filled?: number;
  total?: number;
};

const KEY = 'winter-post-office:mine';
const EVENT = 'winter-post-office:mine';
const EMPTY: Mine[] = [];

let raw: string | null = null;
let list: Mine[] = EMPTY;

function read(): Mine[] {
  let now: string | null = null;
  try {
    now = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY; // 저장소를 못 쓰는 브라우저(사생활 보호 모드 등)에서는 목록 없이 간다
  }
  if (now === raw) return list;
  raw = now;
  try {
    const parsed: unknown = now ? JSON.parse(now) : [];
    list = Array.isArray(parsed) ? parsed.filter((m): m is Mine => !!m && typeof m.editId === 'string' && typeof m.viewId === 'string') : EMPTY;
  } catch {
    list = EMPTY;
  }
  return list;
}

function write(next: Mine[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(EVENT));
}

/** 목록 맨 앞에 넣는다. 이미 있으면 바뀐 값만 덮어쓴다 */
export function saveMine(entry: Omit<Mine, 'savedOn'>) {
  const all = read();
  const old = all.find((m) => m.editId === entry.editId);
  if (old) {
    const merged = { ...old, ...entry };
    if (JSON.stringify(merged) === JSON.stringify(old)) return;
    write(all.map((m) => (m === old ? merged : m)));
    return;
  }
  const d = new Date();
  const savedOn = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  write([{ ...entry, savedOn }, ...all]);
}

export function removeMine(editId: string) {
  write(read().filter((m) => m.editId !== editId));
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

/** 서버에서 그릴 때와 화면에 붙기 전에는 빈 목록이다 */
export function useMine(): Mine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
