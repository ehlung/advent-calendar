// 크리스마스 캘린더의 칸. 열린 칸은 우표, 잠긴 칸과 준비 중인 칸은 점선 빈자리다.
import type { CSSProperties, ReactNode } from 'react';
import { LockIcon, PenIcon, PlusIcon } from '@/components/ui/icons';
import type { Tile } from '@/lib/layout';
import { FONT, GRAY } from '../tokens';
import { ICONS, SKINS, type IconName } from './icons';

const PAPER = '#FBF3E1';
const DARK = '#3A211C';
const DOTS: CSSProperties = {
  backgroundImage: 'radial-gradient(rgba(255,255,255,.5) 1px, transparent 1.6px), radial-gradient(rgba(255,255,255,.35) 1.2px, transparent 1.8px)',
  backgroundSize: '22px 22px, 34px 34px',
  backgroundPosition: '4px 6px, 15px 20px',
};

export const area = (t: Tile): CSSProperties => ({ gridArea: `${t.r + 1} / ${t.c + 1} / span ${t.h} / span ${t.w}` });

export function XmasIcon({ name, size }: { name: IconName; size: number }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true" style={{ flexShrink: 0 }}>
      {ICONS[name].map(([d, fill], i) => (
        <path key={i} d={d} fill={fill} fillRule={i === 0 && name === 'wreath' ? 'evenodd' : undefined} />
      ))}
    </svg>
  );
}

type StampProps = {
  tile: Tile;
  /** 칸 순서. 우표 종류를 고른다 */
  index: number;
  day: number;
  mon: string;
  today?: boolean;
  /** 누를 수 있는 칸이면 준다 */
  onClick?: () => void;
  /** 손이나 마우스가 칸에 닿았을 때. 열기 전에 사진을 미리 받는 데 쓴다 */
  onWarm?: () => void;
  label?: string;
  /** 편집 캘린더의 빈 칸: 회색으로 바꾸고 "쓰기"를 얹는다 */
  empty?: boolean;
};

export function XmasStamp({ tile: t, index, day, mon, today, onClick, onWarm, label, empty }: StampProps) {
  const { icon, panel, ink, caption } = SKINS[index % SKINS.length];
  const pw = t.wpx - 18;
  const ph = t.hpx - 18;
  const row = pw / ph >= 1.4;
  const large = Math.min(pw, ph) >= 120;
  let inner: ReactNode;
  if (row) {
    const S = Math.floor(Math.min(ph - 14, pw * 0.46, 150));
    const big = ph >= 120;
    inner = (
      <div style={{ flexGrow: 1, minWidth: 0, padding: '7px 9px', backgroundColor: panel, ...DOTS, color: ink, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ alignSelf: 'stretch', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0, fontFamily: FONT.elite }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ fontSize: big ? 34 : 24, lineHeight: `${big ? 34 : 24}px` }}>{day}</div>
            <div style={{ fontSize: 10, lineHeight: '12px', letterSpacing: 1 }}>{mon}</div>
          </div>
          {ph >= 80 && <div style={{ fontSize: big ? 15 : 12, lineHeight: `${big ? 18 : 14}px`, whiteSpace: 'nowrap' }}>{caption}</div>}
        </div>
        <XmasIcon name={icon} size={Math.max(S, 12)} />
      </div>
    );
  } else {
    const huge = Math.min(pw, ph) >= 250;
    const num = huge ? 34 : large ? 24 : 15;
    const monSize = large ? 11 : 9;
    const cap = ph >= 108 ? (huge ? 17 : large ? 14 : 11) : 0;
    const room = Math.min(pw - 12, ph - 12 - (num + 2) - (cap ? cap + 4 : 0) - (large ? 8 : 2));
    const S = Math.max(Math.floor(large ? room * 0.62 : room), 12);
    const D = Math.floor(room * 0.94);
    const light = ink === DARK;
    inner = (
      <div style={{ flexGrow: 1, minWidth: 0, padding: '6px 7px', backgroundColor: panel, ...DOTS, color: ink, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', fontFamily: FONT.elite }}>
        <div style={{ alignSelf: 'stretch', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: num, lineHeight: `${num + 2}px` }}>{day}</span>
          <span style={{ fontSize: monSize, lineHeight: `${num + 2}px`, letterSpacing: 0.5 }}>{mon}</span>
        </div>
        {large ? (
          <div style={{ position: 'relative', flexShrink: 0, width: D, height: D, borderRadius: '50%', background: light ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.13)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ position: 'absolute', inset: 6, borderRadius: '50%', border: `1.5px dashed ${light ? 'rgba(58,33,28,.45)' : 'rgba(251,243,225,.5)'}` }} />
            <XmasIcon name={icon} size={S} />
          </div>
        ) : (
          <XmasIcon name={icon} size={S} />
        )}
        {cap > 0 && <div style={{ fontSize: cap, lineHeight: `${cap + 4}px`, whiteSpace: 'nowrap' }}>{caption}</div>}
      </div>
    );
  }
  const face: CSSProperties = { display: 'flex', width: '100%', height: '100%', padding: 9, background: PAPER, textDecoration: 'none', textAlign: 'left', border: 'none', borderRadius: 0 };
  return (
    <div style={{ ...area(t), position: 'relative', ...(today ? { zIndex: 1, transform: 'rotate(-3deg)' } : null) }}>
      <div style={{ height: '100%', filter: `${empty ? GRAY + ' ' : ''}drop-shadow(0 2px 2px rgba(60,0,0,.4))`, opacity: empty ? 0.88 : undefined }}>
        {onClick ? (
          <button type="button" className="stamp" onClick={onClick} onPointerEnter={onWarm} onPointerDown={onWarm} onFocus={onWarm} aria-label={label} style={face}>
            {inner}
          </button>
        ) : (
          <div className="stamp" style={face}>
            {inner}
          </div>
        )}
      </div>
      {today && (
        <div style={{ position: 'absolute', top: -8, right: -6, padding: '3px 9px', borderRadius: 12, background: '#1F5B3A', color: '#FFF8EA', fontFamily: FONT.batang, fontSize: 12, fontWeight: 700, lineHeight: '16px' }}>오늘</div>
      )}
      {empty && <WritePill />}
    </div>
  );
}

/** 편집 캘린더의 빈 칸에 얹는 "쓰기" */
export function WritePill() {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', display: 'flex', alignItems: 'center', gap: 3, padding: '4px 9px 4px 6px', borderRadius: 14, background: '#3A211C', color: '#FFF8EA', fontFamily: FONT.dodum, fontSize: 12, fontWeight: 400, lineHeight: '16px', letterSpacing: 0, whiteSpace: 'nowrap', pointerEvents: 'none' }}>
      <PlusIcon size={12} width={2.4} />
      쓰기
    </div>
  );
}

/** 아직 날짜가 안 된 칸(잠김)과, 날짜는 지났는데 비어 있는 칸(준비 중) */
export function XmasPlaceholder({ tile: t, day, label, text, pending }: { tile: Tile; day: number; label: string; text: string; pending?: boolean }) {
  const row = t.wpx / t.hpx >= 1.4;
  return (
    <div
      role="img"
      aria-label={label}
      style={{ ...area(t), margin: 4, border: pending ? '1.5px dotted rgba(255,248,234,.85)' : '1.5px dashed rgba(255,248,234,.8)', borderRadius: 4, background: pending ? 'rgba(255,248,234,.1)' : 'rgba(110,14,20,.5)', display: 'flex', flexDirection: row ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: row ? 12 : 4, color: '#FFF8EA' }}
    >
      {pending ? <PenIcon size={18} /> : <LockIcon size={18} />}
      <div style={{ fontFamily: FONT.elite, fontSize: 22, lineHeight: '24px' }}>{day}</div>
      <div style={{ fontSize: 12, lineHeight: '16px', whiteSpace: 'nowrap' }}>{text}</div>
    </div>
  );
}
