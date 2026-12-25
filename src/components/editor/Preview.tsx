'use client';

// 쓰기 화면에서 보는 받는 사람 화면. 아직 저장하지 않은 내용으로 엽서를 그린다.
import { useEffect, useRef, type ReactNode } from 'react';
import { useScrollLock } from '@/lib/useScrollLock';
import { useWindowSize } from '@/lib/useWindowSize';
import { FitBox } from '@/components/postcard/Fit';
import { CardStage } from '@/components/postcard/Postcard';
import { GiftStage } from '@/components/postcard/Gift';
import { BackIcon } from '@/components/ui/icons';
import { cardMeta } from '@/lib/cardMeta';
import { formatDotted } from '@/lib/dates';
import { era } from '@/lib/cardMeta';
import { CARD_BG, FONT, VIEW } from '@/themes/tokens';
import type { DateString, Theme } from '@/types/mail';
import type { Draft } from './CardEditor';

/** 350x760 무대를 둘러싼 칸의 크기에 맞게 줄인다. 부모는 display: flex여야 한다 */
export function Fit({ children }: { children: ReactNode }) {
  return (
    <FitBox w={350} h={760} minHeight={240}>
      {children}
    </FitBox>
  );
}

/** 저장하지 않은 내용으로 그린 엽서. date는 칸의 날짜이거나 엽서에 적을 날짜다 */
export function DraftCard({ theme, draft, date, index, total }: { theme: Theme; draft: Draft; date: DateString; index?: number; total?: number }) {
  return <CardStage theme={theme} h={760} card={{ title: draft.title, letter: draft.letter, photos: draft.photos, song: draft.song }} {...cardMeta(theme, date, index, total)} player={null} nav={index ? {} : undefined} />;
}

export function DraftGift({ theme, draft, endDate, total }: { theme: Theme; draft: Draft; endDate: DateString; total: number }) {
  return <GiftStage theme={theme} h={760} gift={{ letter: draft.letter || (draft.photos.length ? '' : '편지를 쓰면 여기에 보여요.'), photos: draft.photos }} dateText={theme === 'christmas' ? formatDotted(endDate) : era(endDate)} countText={`${total} / ${total}`} />;
}

/** 폰에서 "미리 보기"를 누르면 화면 전체로 보여 준다 */
export function PreviewOverlay({ theme, onClose, children }: { theme: Theme; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const win = useWindowSize();
  useScrollLock();
  useEffect(() => {
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // 돌아가는 단추는 받는 사람 화면의 "캘린더로"와 같은 자리(왼쪽 위)에 둔다
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="받는 사람 화면 미리 보기" data-tint={CARD_BG[theme].backgroundColor} style={{ position: 'fixed', inset: 0, zIndex: 45, outline: 'none', ...CARD_BG[theme], color: VIEW[theme].cardColor, fontFamily: VIEW[theme].cardFont, display: 'flex', flexDirection: 'column', padding: '12px 20px 20px', gap: 8 }}>
      <button type="button" onClick={onClose} style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 4, height: 44, flexShrink: 0, padding: 0, border: 'none', background: 'none', color: 'inherit', fontFamily: FONT.dodum, fontSize: 15 }}>
        <BackIcon />
        쓰기로
      </button>
      {/* 높이는 잰 값으로 준다. 주소창이 접혀 화면이 길어져도 엽서 크기와 자리가 그대로다 */}
      <div style={{ height: win ? win.h - 12 - 44 - 8 - 20 : undefined, flexGrow: win ? 0 : 1, flexShrink: 0, minHeight: 0, display: 'flex', pointerEvents: 'none' }}>
        <Fit>{children}</Fit>
      </div>
    </div>
  );
}
