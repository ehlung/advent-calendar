'use client';

// 캘린더에서 연 엽서와 마지막 선물을 화면에 놓는 틀.
// 폰은 화면 전체를 쓰고, 아이패드와 컴퓨터는 캘린더 위에 어두운 막을 깔고 그 위에 올린다.
import { useEffect, type ReactNode } from 'react';
import { Scaled, fitStage } from '@/components/postcard/Fit';
import { BackIcon, CloseIcon } from '@/components/ui/icons';
import { deviceOf } from '@/lib/layout';
import { useScrollLock } from '@/lib/useScrollLock';
import type { WindowSize } from '@/lib/useWindowSize';
import { CARD_BG, FONT, VIEW } from '@/themes/tokens';
import type { Theme } from '@/types/mail';

type Props = {
  theme: Theme;
  win: WindowSize;
  onClose: () => void;
  /** 화면 읽기 프로그램에 알려 줄 이름. "12월 25일 엽서" */
  label: string;
  /** 350px 무대가 줄어들 수 있는 가장 낮은 높이 */
  minH: number;
  /** 컴퓨터에서 1280x800 무대를 따로 쓸 때 준다 */
  desk?: ReactNode;
  children: (h: number) => ReactNode;
};

export function StageFrame({ theme, win, onClose, label, minH, desk, children }: Props) {
  const device = deviceOf(win.w);
  const v = VIEW[theme];

  useScrollLock();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (device === 'phone') {
    const fit = fitStage(win.w - 40, win.h - 12 - 44 - 8 - 20, minH, 1.25);
    return (
      <div role="dialog" aria-modal="true" aria-label={label} data-tint={CARD_BG[theme].backgroundColor} style={{ position: 'fixed', inset: 0, zIndex: 30, overflowX: 'hidden', overflowY: 'auto', ...CARD_BG[theme], color: v.cardColor, fontFamily: v.cardFont }}>
        <div style={{ minHeight: '100%', padding: '12px 20px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" onClick={onClose} style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 4, height: 44, flexShrink: 0, padding: 0, border: 'none', background: 'none', color: 'inherit', fontFamily: FONT.dodum, fontSize: 15 }}>
            <BackIcon />
            캘린더로
          </button>
          {/* 주소창이 접혀 화면이 길어져도 엽서가 따라 내려가지 않게, 남는 높이 대신 잰 높이를 준다 */}
          <div style={{ minHeight: win.h - 12 - 44 - 8 - 20, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Scaled w={350} h={fit.h} scale={fit.scale}>
              {children(fit.h)}
            </Scaled>
          </div>
        </div>
      </div>
    );
  }

  // 닫기 단추가 위에 있으니 아래에도 같은 만큼 비워서 위아래 여백을 맞춘다
  const EDGE = 84;
  let stage: ReactNode;
  if (device === 'desktop' && desk) {
    const scale = Math.min(win.w / 1280, win.h / 800, 1.5);
    stage = (
      <Scaled w={1280} h={800} scale={scale}>
        {desk}
      </Scaled>
    );
  } else {
    const fit = fitStage(win.w - 80, win.h - EDGE * 2, minH, device === 'tablet' ? 1.33 : 1.2, 0.5);
    stage = (
      <div style={{ padding: `${EDGE}px 40px` }}>
        <Scaled w={350} h={fit.h} scale={fit.scale}>
          {children(fit.h)}
        </Scaled>
      </div>
    );
  }
  return (
    <div role="dialog" aria-modal="true" aria-label={label} style={{ position: 'fixed', inset: 0, zIndex: 30, overflowX: 'hidden', overflowY: 'auto', background: device === 'desktop' ? v.dimDesk : v.dim, color: v.cardColor, fontFamily: v.cardFont }}>
      <div style={{ minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{stage}</div>
      <button type="button" onClick={onClose} aria-label="엽서 닫기" style={{ position: 'absolute', right: 32, top: 24, display: 'inline-flex', alignItems: 'center', gap: 8, height: 44, padding: 0, border: 'none', background: 'none', color: 'inherit', fontFamily: FONT.dodum, fontSize: 15 }}>
        닫기
        <CloseIcon size={18} />
      </button>
    </div>
  );
}
