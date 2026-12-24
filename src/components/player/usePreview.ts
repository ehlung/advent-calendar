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

export function usePreview(url: string | null): Player {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(PREVIEW_SECONDS);

  useEffect(() => {
    if (!url) return;
    const audio = new Audio();
    audio.preload = 'none';
    audio.src = url;
    ref.current = audio;
    const onTime = () => setTime(audio.currentTime);
    const onMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnd = () => {
      setPlaying(false);
      setTime(0);
      audio.currentTime = 0;
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnd);
    return () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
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
