'use client';

import { useSyncExternalStore } from 'react';

export type WindowSize = { w: number; h: number };

let cache: WindowSize = { w: 0, h: 0 };

function read(): WindowSize {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (cache.w !== w || cache.h !== h) cache = { w, h };
  return cache;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

/** 창 크기. 서버에서 그릴 때와 화면에 붙기 전에는 null이다 */
export function useWindowSize(): WindowSize | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
