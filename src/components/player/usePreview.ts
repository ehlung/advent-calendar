'use client';

// 30초 미리듣기 재생. 노래와 관련된 코드는 이 폴더와 src/lib/songs.ts에 모아 둔다 (docs/decisions/2026-12-24-노래-방식.md).
import { useCallback, useEffect, useRef, useState } from 'react';

export type Player = {
  playing: boolean;
  /** 초 단위 */
  time: number;
  duration: number;
  toggle: () => void;
  /** 0에서 1 사이의 위치로 옮긴다 */
  seek: (ratio: number) => void;
  stop: () => void;
};

/** 미리듣기는 30초다. 파일을 읽기 전에는 이 값을 보여 준다 */
const PREVIEW_SECONDS = 30;

/**
 * 소리를 내는 요소는 사이트에 하나만 둔다.
 * 브라우저는 사람이 누른 그 순간에 시작한 재생만 허락한다. 엽서 화면은 누른 뒤에 그려지므로,
 * 엽서가 자기 요소를 만들어 재생을 시작하면 이미 늦다. 그래서 누르는 쪽(봉투, 캘린더 칸, 이전과 다음 단추)이
 * startPreview로 먼저 재생을 시작하고, 엽서는 같은 요소에 붙어서 재생 상태만 보여 준다.
 */
let shared: HTMLAudioElement | null = null;
let current: string | null = null;
/** 지금 화면에 떠 있는 엽서의 수. 0이 되면 소리를 멈춘다 */
let holders = 0;

function audioFor(url: string): HTMLAudioElement {
  if (!shared) {
    shared = new Audio();
    shared.preload = 'none';
  }
  if (current !== url) {
    shared.src = url;
    current = url;
  }
  return shared;
}

/** 엽서를 여는 단추의 onClick 안에서 부른다. 브라우저가 막으면 조용히 넘어가고, 받는 사람이 재생 단추를 누르면 된다 */
export function startPreview(url: string | null | undefined) {
  if (!url) return;
  const audio = audioFor(url);
  if (audio.currentTime > 0) audio.currentTime = 0;
  audio.play().catch(() => {});
}

export function usePreview(url: string | null): Player {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(PREVIEW_SECONDS);

  useEffect(() => {
    if (!url) return;
    const audio = audioFor(url);
    ref.current = audio;
    const onMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
    };
    // 엽서가 그려지기 전에 재생이 시작됐을 수 있어서, 붙자마자 지금 상태를 한 번 읽는다
    const sync = () => {
      setPlaying(!audio.paused);
      setTime(audio.currentTime);
      onMeta();
    };
    const onEnd = () => {
      audio.currentTime = 0;
      sync();
    };
    const first = requestAnimationFrame(sync);
    holders += 1;
    audio.addEventListener('timeupdate', sync);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('play', sync);
    audio.addEventListener('pause', sync);
    audio.addEventListener('ended', onEnd);
    return () => {
      cancelAnimationFrame(first);
      // 엽서가 닫혔을 때만 멈춘다. 다음 엽서로 넘어갈 때는 떼자마자 새 엽서가 붙고, 그 엽서의 노래가 이미 시작돼 있다.
      // 그래서 바로 멈추지 않고, 이번 화면 갱신이 끝난 뒤에도 붙은 엽서가 없을 때 멈춘다.
      holders -= 1;
      queueMicrotask(() => {
        if (holders === 0) audio.pause();
      });
      audio.removeEventListener('timeupdate', sync);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('play', sync);
      audio.removeEventListener('pause', sync);
      audio.removeEventListener('ended', onEnd);
      ref.current = null;
      setPlaying(false);
      setTime(0);
      setDuration(PREVIEW_SECONDS);
    };
  }, [url]);

  const toggle = useCallback(() => {
    const audio = ref.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }, []);

  const seek = useCallback(
    (ratio: number) => {
      const audio = ref.current;
      if (!audio) return;
      const next = Math.min(Math.max(ratio, 0), 1) * duration;
      audio.currentTime = next;
      setTime(next);
    },
    [duration],
  );

  const stop = useCallback(() => ref.current?.pause(), []);

  return { playing, time, duration, toggle, seek, stop };
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
