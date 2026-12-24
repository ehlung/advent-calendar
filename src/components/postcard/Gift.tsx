'use client';

// 마지막 선물. 엽서와 달리 LP판, 제목, 노래가 없고 사진과 편지만 담는다.
// 크리스마스는 세로로 긴 티켓, 붉은 양은 금색 테두리를 두른 붉은 카드다.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useScrollLock } from '@/lib/useScrollLock';
import { CloseIcon, SearchIcon } from '@/components/ui/icons';
import { FONT } from '@/themes/tokens';
import type { Theme } from '@/types/mail';
import { Photos } from './Postcard';

/** fullUrl은 크게 볼 때 쓰는 큰 사진이다. 아직 저장하지 않은 사진에는 없다 */
export type GiftView = { letter: string; photos: { url: string; fullUrl?: string }[] };

const URL_RE = /(https?:\/\/[^\s<>"']+)/g;

/** 편지에 적은 주소를 누를 수 있는 링크로 바꾼다 */
function Linked({ text, color }: { text: string; color: string }) {
  return (
    <>
      {text.split(URL_RE).map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" style={{ color, textDecoration: 'underline', textUnderlineOffset: 3, overflowWrap: 'anywhere' }}>
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </>
  );
}

/**
 * 사진을 화면 전체로 크게 본다. 선물은 배율을 바꿔 그리는 무대 안에 있어서, 그 안에 두면 창이 무대 크기에 갇힌다.
 * 그래서 body 바로 아래에 따로 그린다. 닫기 단추, Esc, 사진 바깥을 누르는 것으로 돌아간다.
 */
function Lightbox({ photos, onClose }: { photos: { url: string }[]; onClose: () => void }) {
  useScrollLock();
  useEffect(() => {
    // 선물 화면도 Esc로 닫히므로, 여기서 먼저 받아 사진 창만 닫는다
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="사진 크게 보기" style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(10,4,4,.94)', color: '#FBF3E1', fontFamily: FONT.dodum, display: 'flex', flexDirection: 'column' }}>
      <button type="button" onClick={onClose} aria-label="사진 창 닫기" tabIndex={-1} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', padding: 0, border: 'none', background: 'none' }} />
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end', height: 60, flexShrink: 0, padding: '8px 20px', pointerEvents: 'none' }}>
        <button type="button" onClick={onClose} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 44, padding: '0 4px', border: 'none', background: 'none', color: 'inherit', fontSize: 15, pointerEvents: 'auto' }}>
          닫기
          <CloseIcon size={18} />
        </button>
      </div>
      <div style={{ position: 'relative', flex: '1 1 0', minHeight: 0, margin: '0 20px 28px', display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
        <Photos photos={photos} slot="transparent" ink="#FBF3E1" fit="contain" style={{ width: '100%', maxWidth: 1100, height: '100%', pointerEvents: 'auto' }} />
      </div>
    </div>,
    document.body,
  );
}

function GiftPhoto({ photos, height, mat, slot, ink, pill, radius, onZoom }: { photos: { url: string }[]; height: number | null; mat: string; slot: string; ink: string; pill: string; radius: number; onZoom: () => void }) {
  return (
    <div style={{ position: 'relative', height: height ?? undefined, flex: height === null ? '1 1 0' : undefined, minHeight: 0, flexShrink: height === null ? undefined : 0, padding: 10, background: mat }}>
      <Photos photos={photos} slot={slot} ink={ink} fit="contain" style={{ height: '100%', background: mat }} />
      <button type="button" onClick={onZoom} style={{ position: 'absolute', right: 8, bottom: 8, display: 'inline-flex', alignItems: 'center', gap: 4, height: 28, padding: '0 10px 0 8px', border: 'none', borderRadius: radius, background: ink, color: pill, fontSize: 12, lineHeight: '16px' }}>
        <SearchIcon size={14} />
        크게 보기
      </button>
    </div>
  );
}

function Body({ theme, gift, short, base, look }: { theme: Theme; gift: GiftView; short: number; base: number; look: { mat: string; slot: string; ink: string; pill: string; radius: number; link: string } }) {
  const [zoom, setZoom] = useState(false);
  const hasLetter = gift.letter.trim() !== '';
  const hasPhoto = gift.photos.length > 0;
  return (
    <>
      {hasPhoto && <GiftPhoto photos={gift.photos} height={hasLetter ? Math.max(150, Math.round(base - short * 0.6)) : null} {...look} onZoom={() => setZoom(true)} />}
      {hasLetter && (
        <div className={`scroll-${theme}`} tabIndex={0} style={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto', paddingRight: 12 }}>
          <p className="user-text" style={{ margin: 0, fontSize: 15, fontWeight: theme === 'christmas' ? undefined : 500, lineHeight: theme === 'christmas' ? '26px' : '27px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            <Linked text={gift.letter} color={look.link} />
          </p>
        </div>
      )}
      {zoom && <Lightbox photos={gift.photos.map((p) => ({ url: p.fullUrl ?? p.url }))} onClose={() => setZoom(false)} />}
    </>
  );
}

function Stub({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontFamily: FONT.elite }}>
      <span style={{ fontSize: 10, lineHeight: '12px', letterSpacing: 2, opacity: 0.8 }}>{k}</span>
      <span style={{ fontSize: 17, lineHeight: '20px' }}>{v}</span>
    </div>
  );
}

export type GiftProps = {
  theme: Theme;
  gift: GiftView;
  /** 무대 높이 (600~760) */
  h: number;
  /** "2026.12.25" 같은 마지막 날 */
  dateText: string;
  /** "12 / 12" 같은 칸 수 */
  countText: string;
};

/** 가로 350px, 세로 h인 무대에 그린다 */
export function GiftStage({ theme, gift, h, dateText, countText }: GiftProps) {
  const short = 760 - h;
  if (theme === 'christmas') {
    const H = h - 20; // 티켓 전체
    const P = H - 28; // 안쪽 종이
    const bite = `radial-gradient(circle 11px at 0 ${H - 110}px,#0000 98%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle 11px at 100% ${H - 110}px,#0000 98%,#000) 100% 0/51% 100% no-repeat`;
    const mask: CSSProperties = { WebkitMask: bite, mask: bite };
    return (
      <div style={{ position: 'relative', width: 350, height: h, fontFamily: FONT.dodum, fontSize: 16, lineHeight: 'normal', textAlign: 'left' }}>
        <div style={{ position: 'absolute', left: 0, top: 10, width: 350, height: H, filter: 'drop-shadow(0 4px 10px rgba(40,0,0,.5))' }}>
          <div style={{ position: 'relative', height: '100%', background: 'repeating-linear-gradient(135deg, #C8372D 0 12px, #FBF3E1 12px 20px, #2F6B4F 20px 32px, #FBF3E1 32px 40px)', ...mask }}>
            <div className="tkp" style={{ position: 'absolute', left: 14, top: 14, width: 322, height: P, background: '#FBF3E1', color: '#3A211C' }}>
              <div style={{ position: 'absolute', left: 0, top: 0, width: 322, height: P - 96, padding: '20px 20px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ height: 64, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontFamily: FONT.elite, fontSize: 11, lineHeight: '16px', letterSpacing: 1.5, color: '#C8372D' }}>CHRISTMAS GIFT TICKET</div>
                    <h1 style={{ margin: '4px 0 0', fontFamily: FONT.bagel, fontWeight: 400, fontSize: 30, lineHeight: '40px', color: '#2F6B4F' }}>마지막 선물</h1>
                  </div>
                  <svg viewBox="0 0 76 64" width="76" height="64" aria-hidden="true">
                    <path d="M48 13l-10 13h6l-11 13h7l-11 14h38l-11-14h7l-11-13h6z" fill="#2F6B4F" />
                    <path d="M44.5 53h7v8h-7z" fill="#6B4A32" />
                    <path d="M48 3l2 4.3 4.7.6-3.4 3.3.8 4.7-4.1-2.3-4.1 2.3.8-4.7-3.4-3.3 4.7-.6z" fill="#E3A93B" />
                    <circle cx="44" cy="30" r="2.2" fill="#C8372D" />
                    <circle cx="53" cy="41" r="2.2" fill="#E3A93B" />
                    <circle cx="41" cy="46" r="2.2" fill="#C8372D" />
                    <circle cx="57" cy="48" r="2" fill="#C8372D" />
                    <path d="M12 20l1.4 4.1 4.1 1.4-4.1 1.4L12 31l-1.4-4.1-4.1-1.4 4.1-1.4zM22 44l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM70 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#E3A93B" />
                  </svg>
                </div>
                <Body theme={theme} gift={gift} short={short} base={288} look={{ mat: '#EFE2C4', slot: '#DCCBA8', ink: '#3A211C', pill: '#FBF3E1', radius: 14, link: '#C8372D' }} />
              </div>
              <div style={{ position: 'absolute', left: 0, top: P - 96, width: 322, height: 96, padding: '6px 30px 0', background: '#C8372D', color: '#FBF3E1', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Stub k="DATE" v={dateText} />
                <Stub k="OPENED" v={countText} />
                <svg viewBox="0 0 60 60" width="44" height="44" aria-hidden="true">
                  <path d="M12 27h36v25H12z" fill="#FBF3E1" />
                  <path d="M9 19h42v9H9z" fill="#F1E3C2" />
                  <path d="M27 19h6v33h-6z" fill="#E3A93B" />
                  <path d="M30 19c-8-12-18-4-10 0zM30 19c8-12 18-4 10 0z" fill="#E3A93B" />
                </svg>
              </div>
              <svg viewBox={`0 0 322 ${P}`} width="322" height={P} fill="none" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
                <path d={`M18.03 6H303.97A19 19 0 0 0 316 18.03V${P - 106}H6V18.03A19 19 0 0 0 18.03 6Z`} stroke="#C8372D" strokeWidth="1.2" />
                <path d={`M6 ${P - 84}H316V${P - 18.03}A19 19 0 0 0 303.97 ${P - 6}H18.03A19 19 0 0 0 6 ${P - 18.03}Z`} stroke="#FBF3E1" strokeOpacity=".7" strokeWidth="1.2" />
                <path d={`M0 ${P - 95}H322`} stroke="#FBF3E1" strokeWidth="2" strokeDasharray="7 6" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div style={{ position: 'relative', width: 350, height: h, fontFamily: FONT.serif, fontSize: 16, lineHeight: 'normal', textAlign: 'left' }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, top: 30, width: 350, height: h - 40, padding: 6, borderRadius: 3, background: '#B5201F', boxShadow: '0 0 0 2px #E8C98A, 0 6px 16px rgba(20,0,0,.55)' }}>
        <div style={{ height: '100%', border: '1px solid #E8C98A' }} />
      </div>
      <div aria-hidden="true" style={{ position: 'absolute', left: 22, top: 50, width: 306, display: 'flex', justifyContent: 'space-between', fontSize: 11, lineHeight: '16px', letterSpacing: 2, color: '#E8C98A' }}>
        <span>謹賀新年</span>
        <span>{dateText}</span>
      </div>
      <svg viewBox="0 0 60 60" width="76" height="76" aria-hidden="true" style={{ position: 'absolute', left: 137, top: 2 }}>
        <path d="M27 34l-3 22M33 34l3 22" stroke="#E8C98A" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M30 30c-14-10-24-2-18 6s14 2 18-6zM30 30c14-10 24-2 18 6s-14 2-18-6zM30 30c-8-14-6-26 0-26s8 12 0 26z" fill="#B5201F" stroke="#E8C98A" strokeWidth="2.5" />
        <circle cx="30" cy="31" r="5.5" fill="#E8C98A" />
      </svg>
      <h1 style={{ position: 'absolute', left: 0, top: 84, width: 350, margin: 0, paddingLeft: 4, textAlign: 'center', fontWeight: 900, fontSize: 24, lineHeight: '34px', letterSpacing: 4, color: '#F4EDE0' }}>마지막 선물</h1>
      <div className="notch" style={{ position: 'absolute', left: 16, top: 130, width: 318, height: h - 156, padding: 16, background: '#F4EDE0', color: '#2A1A17', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Body theme={theme} gift={gift} short={short} base={344} look={{ mat: '#E9DFCE', slot: '#D9CCB8', ink: '#2A1A17', pill: '#F4EDE0', radius: 2, link: '#B5201F' }} />
      </div>
    </div>
  );
}
