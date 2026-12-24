// 붉은 양 캘린더의 칸. 홀수 번째 칸은 양, 짝수 번째 칸은 福 도장이고 색이 번갈아 뒤집힌다.
import type { CSSProperties, ReactNode } from 'react';
import { LockIcon, PenIcon } from '@/components/ui/icons';
import type { Tile } from '@/lib/layout';
import { area, WritePill } from '../christmas/Stamp';
import { GRAY } from '../tokens';

export const IV = '#F4EDE0';
export const RED = '#B5201F';
export const INK = '#2A1A17';
export const GOLD = '#E8C98A';

export function Sheep({ width, body, face, label }: { width: number; body: string; face: string; label?: string }) {
  return (
    <svg viewBox="0 0 60 44" width={width} height={Math.round((width * 44) / 60)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ flexShrink: 0 }}>
      <path d="M22 34v8M40 34v8" stroke={face} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="22" cy="20" r="10" fill={body} />
      <circle cx="32" cy="15" r="11" fill={body} />
      <circle cx="43" cy="20" r="10" fill={body} />
      <circle cx="38" cy="28" r="10" fill={body} />
      <circle cx="26" cy="29" r="9" fill={body} />
      <ellipse cx="11" cy="22" rx="6" ry="7.5" fill={face} />
    </svg>
  );
}

/** 福 도장 */
export function Bok({ size, bg, color }: { size: number; bg: string; color: string }) {
  return (
    <div aria-hidden="true" style={{ flexShrink: 0, width: size, height: size, borderRadius: 4, background: bg, color, fontSize: Math.round(size * 0.66), fontWeight: 900, lineHeight: `${size - 1}px`, textAlign: 'center' }}>
      福
    </div>
  );
}

type TileProps = {
  tile: Tile;
  /** 1부터 세는 칸 순서. 그림과 색을 고른다 */
  order: number;
  /** "1.5"처럼 칸에 적는 날짜 */
  text: string;
  today?: boolean;
  onClick?: () => void;
  /** 손이나 마우스가 칸에 닿았을 때. 열기 전에 사진을 미리 받는 데 쓴다 */
  onWarm?: () => void;
  label?: string;
  empty?: boolean;
};

export function SheepTile({ tile: t, order, text, today, onClick, onWarm, label, empty }: TileProps) {
  const row = t.wpx / t.hpx >= 1.4;
  const inv = order % 2 === 0;
  const paper = inv ? RED : IV;
  const ink = inv ? IV : RED;
  const frame = today ? '#C9A45A' : ink;
  const iw = t.wpx - 12;
  const ih = t.hpx - 12;
  const large = Math.min(iw, ih) >= 120;
  const size = large ? 18 : 13;
  let art: ReactNode;
  if (!inv) {
    const sw = Math.floor(row ? Math.min(iw * 0.42, (ih - 16) * 1.36) : Math.min(iw - 16, (ih - size - 30) * 1.36, 130));
    art = <Sheep width={Math.max(sw, 16)} body={ink} face={INK} />;
  } else {
    const s = Math.floor(row ? Math.min(ih - 20, 64) : Math.min(iw - 20, ih - size - 34, 84));
    art = <Bok size={Math.max(s, 14)} bg={ink} color={paper} />;
  }
  const face: CSSProperties = { display: 'flex', width: '100%', height: '100%', padding: 5, borderRadius: 3, background: paper, boxShadow: '0 2px 5px rgba(30,0,0,.4)', textDecoration: 'none', border: 'none', filter: empty ? GRAY : undefined, opacity: empty ? 0.88 : undefined };
  const inner = (
    <div style={{ flexGrow: 1, minWidth: 0, border: `1px solid ${frame}`, display: 'flex', flexDirection: row ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: row ? 14 : large ? 14 : 8, color: ink }}>
      {art}
      <div style={{ fontSize: size, fontWeight: 700, lineHeight: `${size + 4}px`, letterSpacing: 1 }}>{text}</div>
    </div>
  );
  return (
    <div style={{ ...area(t), position: 'relative' }}>
      {onClick ? (
        <button type="button" onClick={onClick} onPointerEnter={onWarm} onPointerDown={onWarm} onFocus={onWarm} aria-label={label} style={face}>
          {inner}
        </button>
      ) : (
        <div style={face}>{inner}</div>
      )}
      {today && <div style={{ position: 'absolute', top: -8, right: -6, padding: '3px 9px', borderRadius: 2, background: GOLD, color: INK, fontSize: 12, fontWeight: 700, lineHeight: '16px' }}>오늘</div>}
      {empty && <WritePill />}
    </div>
  );
}

export function SheepPlaceholder({ tile: t, text, label, note, pending }: { tile: Tile; text: string; label: string; note: string; pending?: boolean }) {
  const row = t.wpx / t.hpx >= 1.4;
  return (
    <div
      role="img"
      aria-label={label}
      style={{ ...area(t), border: pending ? '1px dotted rgba(244,237,224,.8)' : '1px dashed rgba(244,237,224,.7)', borderRadius: 3, background: pending ? 'rgba(244,237,224,.1)' : 'rgba(60,6,8,.45)', display: 'flex', flexDirection: row ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: row ? 12 : 4, color: IV }}
    >
      {pending ? <PenIcon size={16} /> : <LockIcon size={16} />}
      <div style={{ fontSize: 20, fontWeight: 300, lineHeight: '24px' }}>{text}</div>
      <div style={{ fontSize: 12, lineHeight: '16px', whiteSpace: 'nowrap' }}>{note}</div>
    </div>
  );
}
