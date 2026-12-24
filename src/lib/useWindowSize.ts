'use client';

import { useSyncExternalStore } from 'react';
import { lockPad } from '@/lib/useScrollLock';

export type WindowSize = { w: number; h: number };

let cache: WindowSize = { w: 0, h: 0 };
let inner = { w: 0, h: 0 };

/** 폰 브라우저의 주소창과 도구 막대가 접히고 펴질 때 바뀌는 높이의 상한. 이보다 많이 줄면 자판이 올라온 것으로 본다 */
const BAR_MAX = 160;

/**
 * 배치에 쓸 높이. 폰 브라우저는 스크롤하면 주소창이 접히면서 창 높이가 늘고, 다시 펴지면 준다.
 * 그때마다 칸과 엽서 크기를 다시 계산하면 스크롤하는 동안 화면이 움직이므로, 너비가 그대로인 동안에는
 * 주소창이 펴져 있을 때의 높이(가장 낮은 높이)에 맞춰 두고 바꾸지 않는다. 화면을 돌려 너비가 바뀌면 다시 잰다.
 */
function steadyHeight(iw: number, ih: number): number {
  const phone = iw < 700 && window.matchMedia('(pointer: coarse)').matches;
  if (!phone || iw !== inner.w || cache.h === 0) return ih;
  if (ih > cache.h) return cache.h;
  if (cache.h - ih > BAR_MAX) return cache.h;
  return ih;
}

/**
 * 창 크기를 다시 잰다. 너비는 스크롤바를 뺀 값이다.
 * 스크롤바가 생기면 너비가 줄고, 줄어든 너비로 다시 그리면 스크롤바가 없어져 너비가 다시 늘 수 있다.
 * 이렇게 화면이 왔다 갔다 하지 않게, 창 크기가 그대로인 동안에는 너비를 다시 넓히지 않는다.
 * fresh는 이 제한 없이 처음부터 다시 잴 때 준다. 높이는 steadyHeight가 따로 정한다.
 */
function measure(fresh: boolean): boolean {
  const iw = window.innerWidth;
  const ih = window.innerHeight;
  let w = document.documentElement.clientWidth - lockPad();
  const resized = iw !== inner.w || ih !== inner.h;
  if (!fresh && !resized && w > cache.w) w = cache.w;
  const h = steadyHeight(iw, ih);
  inner = { w: iw, h: ih };
  if (cache.w === w && cache.h === h) return false;
  cache = { w, h };
  return true;
}

/** CSS가 같은 높이를 쓰게 --app-h에 적는다. 화면 높이에 맞추는 곳은 var(--app-h, 100svh)로 쓴다 */
function publish() {
  document.documentElement.style.setProperty('--app-h', `${cache.h}px`);
}

function read(): WindowSize {
  if (cache.w === 0) measure(true);
  return cache;
}

// 여러 화면이 같이 쓴다. 크기는 한 번만 재고, 바뀌었으면 듣고 있는 모두에게 알린다.
const listeners = new Set<() => void>();
let stop: (() => void) | null = null;

function update(fresh = false) {
  if (!measure(fresh)) return;
  publish();
  listeners.forEach((notify) => notify());
}

function subscribe(onChange: () => void): () => void {
  // 화면이 바뀌어 새로 붙을 때는 앞 화면의 스크롤바 때문에 좁게 잰 값이 남아 있을 수 있다
  update(true);
  publish();
  listeners.add(onChange);
  if (!stop) {
    const onResize = () => update();
    window.addEventListener('resize', onResize);
    // 스크롤바가 생길 때는 resize가 오지 않는다
    const observer = new ResizeObserver(onResize);
    observer.observe(document.documentElement);
    stop = () => {
      window.removeEventListener('resize', onResize);
      observer.disconnect();
    };
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0 && stop) {
      stop();
      stop = null;
    }
  };
}

/** 창 크기. 서버에서 그릴 때와 화면에 붙기 전에는 null이다 */
export function useWindowSize(): WindowSize | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
