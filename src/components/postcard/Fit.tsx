'use client';

// 고정 크기로 그린 무대(엽서, 선물, 봉투)를 화면에 맞게 키우거나 줄인다.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/**
 * 가로 350px 무대의 배율과 높이를 정한다. 남는 높이에 맞춰 무대 높이를 minH~760 사이에서 고른다.
 * 그래도 넘치면 floor 배율까지 줄이고, 그보다 낮은 화면에서만 스크롤하게 둔다.
 * 폰은 floor를 1로 두어 글자가 작아지지 않게 하고, 아이패드와 컴퓨터는 낮춰서 스크롤 없이 한 화면에 담는다.
 */
export function fitStage(availW: number, availH: number, minH: number, maxScale: number, floor = 1): { scale: number; h: number } {
  const byWidth = Math.min(maxScale, availW / 350);
  // 높이가 넉넉하지 않으면 무대가 760을 다 쓰지 않는 범위에서 가로를 꽉 채운다
  const scale = Math.max(Math.min(byWidth, availH / minH), Math.min(byWidth, floor));
  const h = Math.round(Math.min(760, Math.max(minH, availH / scale)));
  return { scale, h };
}

/** 안쪽을 scale배로 그리고, 바깥은 그만큼의 자리를 차지한다 */
export function Scaled({ w, h, scale, children, style }: { w: number; h: number; scale: number; children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ width: w * scale, height: h * scale, flexShrink: 0, ...style }}>
      <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>
    </div>
  );
}

/**
 * w x h로 그린 것을 둘러싼 칸의 크기에 맞게 줄여서 가운데에 놓는다 (키우지는 않는다).
 * 그림은 칸 위에 띄워 놓는다. 칸의 높이를 그림이 정하면 화면이 그림 높이만큼 길어져 스크롤이 생긴다.
 * 부모는 display: flex여야 하고, 칸의 크기는 부모가 정한다.
 */
export function FitBox({ w, h, minHeight, className, children }: { w: number; h: number; minHeight?: number; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      // 보이지 않는 칸(display: none)은 크기가 0이다
      if (el.clientWidth === 0 || el.clientHeight === 0) return;
      setScale(Math.max(0.2, Math.min(1, el.clientWidth / w, el.clientHeight / h)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [w, h]);
  return (
    <div ref={box} className={className} style={{ position: 'relative', flex: '1 1 0', minWidth: 0, minHeight }}>
      <Scaled w={w} h={h} scale={scale} style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: (-w * scale) / 2, marginTop: (-h * scale) / 2 }}>
        {children}
      </Scaled>
    </div>
  );
}
