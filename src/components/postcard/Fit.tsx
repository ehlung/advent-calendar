'use client';

// 고정 크기로 그린 무대(엽서, 선물, 봉투)를 화면에 맞게 키우거나 줄인다.
import type { CSSProperties, ReactNode } from 'react';

/**
 * 가로 350px 무대의 배율과 높이를 정한다. 남는 높이에 맞춰 무대 높이를 minH~760 사이에서 고르고,
 * 그래도 넘치면 배율을 줄이지 않고 화면을 스크롤하게 둔다.
 */
export function fitStage(availW: number, availH: number, minH: number, maxScale: number): { scale: number; h: number } {
  const byWidth = Math.min(maxScale, availW / 350);
  // 높이가 넉넉하지 않으면 무대가 760을 다 쓰지 않는 범위에서 가로를 꽉 채운다
  const scale = Math.max(Math.min(byWidth, availH / minH), Math.min(byWidth, 1));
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
