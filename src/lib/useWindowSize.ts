'use client';

import { useSyncExternalStore } from 'react';
import { lockPad } from '@/lib/useScrollLock';

export type WindowSize = { w: number; h: number };

let cache: WindowSize = { w: 0, h: 0 };
let inner = { w: 0, h: 0 };

/**
 * 창 크기를 다시 잰다. 너비는 스크롤바를 뺀 값이다.
 * 스크롤바가 생기면 너비가 줄고, 줄어든 너비로 다시 그리면 스크롤바가 없어져 너비가 다시 늘 수 있다.
 * 이렇게 화면이 왔다 갔다 하지 않게, 창 크기가 그대로인 동안에는 너비를 다시 넓히지 않는다.
 * fresh는 이 제한 없이 처음부터 다시 잴 때 준다.
 */
function measure(fresh: boolean): boolean {
  const iw = window.innerWidth;
  const ih = window.innerHeight;
  let w = document.documentElement.clientWidth - lockPad();
  const resized = iw !== inner.w || ih !== inner.h;
  if (!fresh && !resized && w > cache.w) w = cache.w;
  inner = { w: iw, h: ih };
  if (cache.w === w && cache.h === ih) return false;
  cache = { w, h: ih };
  return true;
}

function read(): WindowSize {
  if (cache.w === 0) measure(true);
  return cache;
}

function subscribe(onChange: () => void): () => void {
  // 화면이 바뀌어 새로 붙을 때는 앞 화면의 스크롤바 때문에 좁게 잰 값이 남아 있을 수 있다
  measure(true);
  const update = () => {
    if (measure(false)) onChange();
  };
  window.addEventListener('resize', update);
  // 스크롤바가 생길 때는 resize가 오지 않는다
  const observer = new ResizeObserver(update);
  observer.observe(document.documentElement);
  return () => {
    window.removeEventListener('resize', update);
    observer.disconnect();
  };
}

/** 창 크기. 서버에서 그릴 때와 화면에 붙기 전에는 null이다 */
export function useWindowSize(): WindowSize | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
