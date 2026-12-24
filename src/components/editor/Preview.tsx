'use client';

// 쓰기 화면에서 보는 받는 사람 화면. 아직 저장하지 않은 내용으로 엽서를 그린다.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Scaled } from '@/components/postcard/Fit';
import { CardStage } from '@/components/postcard/Postcard';
import { GiftStage } from '@/components/postcard/Gift';
import { CloseIcon } from '@/components/ui/icons';
import { cardMeta } from '@/lib/cardMeta';
import { formatDotted } from '@/lib/dates';
import { era } from '@/lib/cardMeta';
import { CARD_BG, VIEW } from '@/themes/tokens';
import type { DateString, Theme } from '@/types/mail';
import type { Draft } from './CardEditor';

/** 350x760 무대를 둘러싼 칸의 크기에 맞게 줄인다 (키우지는 않는다) */
export function Fit({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setScale(Math.max(0.3, Math.min(1, el.clientWidth / 350, el.clientHeight / 760)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} style={{ width: '100%', height: '100%', minHeight: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Scaled w={350} h={760} scale={scale}>
        {children}
      </Scaled>
    </div>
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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="받는 사람 화면 미리 보기" style={{ position: 'fixed', inset: 0, zIndex: 45, ...CARD_BG[theme], color: VIEW[theme].cardColor, fontFamily: VIEW[theme].cardFont, display: 'flex', flexDirection: 'column', padding: '12px 20px 20px', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', height: 44, flexShrink: 0 }}>
        <button type="button" onClick={onClose} autoFocus style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 44, padding: 0, border: 'none', background: 'none', color: 'inherit', fontSize: 15 }}>
          닫기
          <CloseIcon size={18} />
        </button>
      </div>
      <div style={{ flexGrow: 1, minHeight: 0, pointerEvents: 'none' }}>
        <Fit>{children}</Fit>
      </div>
    </div>
  );
}
