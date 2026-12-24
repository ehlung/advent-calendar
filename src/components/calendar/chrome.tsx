// 캘린더 화면의 틀: 머리말, 진행 막대, 칸 격자, 마지막 선물 띠, "나도 만들기".
// 받는 사람 캘린더와 편집 캘린더가 함께 쓴다.
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { ChevronIcon, LockIcon, PlusIcon } from '@/components/ui/icons';
import { parts } from '@/lib/dates';
import { GAP, SMALL_H, SMALL_W, geometry, padOf, wideOf, type Device, type Geometry } from '@/lib/layout';
import { Sheep, GOLD, INK, IV, RED } from '@/themes/sheep-2027/Tile';
import { FONT, GRAY } from '@/themes/tokens';
import type { DateString, Theme } from '@/types/mail';

/** 머리말과 선물 띠의 높이. 격자가 쓸 수 있는 높이를 셈할 때 쓴다 */
export const headHeight = (theme: Theme, device: Device): number => (theme === 'christmas' ? 84 : device === 'desktop' ? 92 : device === 'phone' ? 122 : 150);
export const giftHeight = (theme: Theme): number => (theme === 'christmas' ? 80 : 76);

/** 화면이 아주 넓어도 캘린더는 이 너비까지만 쓴다 */
const MAX_W = 1500;

export type Frame = { device: Device; pad: number; W: number; geo: Geometry; small: boolean; gridBox: number };

/**
 * 창 크기에서 칸 배치를 정한다. chrome은 격자를 뺀 나머지(머리말, 막대, 선물 띠, 여백)의 높이다.
 * 컴퓨터에서 4일 이하는 격자를 720x420으로 줄여 가운데에 놓는다.
 */
export function frameOf(n: number, win: { w: number; h: number }, device: Device, chrome: number, force?: { C: number; R: number }): Frame {
  const pad = padOf(device);
  const W = Math.min(win.w, MAX_W) - pad * 2;
  const avail = Math.max(win.h - chrome, 120);
  const small = device === 'desktop' && n <= 4;
  const geo = small ? geometry(n, Math.min(SMALL_W, W), Math.min(SMALL_H, avail), true, force) : geometry(n, W, avail, wideOf(device), force);
  return { device, pad, W, geo, small, gridBox: avail };
}

export function Grid({ frame, children }: { frame: Frame; children: ReactNode }) {
  const { geo, small, W } = frame;
  const grid: CSSProperties = {
    width: small ? Math.min(SMALL_W, W) : W,
    display: 'grid',
    gridTemplateColumns: `repeat(${geo.C}, minmax(0, 1fr))`,
    gridAutoRows: geo.uh,
    columnGap: GAP,
    rowGap: geo.p,
    flexShrink: 0,
  };
  if (!small) return <div style={grid}>{children}</div>;
  return (
    <div style={{ height: frame.gridBox, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={grid}>{children}</div>
    </div>
  );
}

/** "12월 14일부터 25일까지" */
export function rangeText(start: DateString, end: DateString): string {
  const a = parts(start);
  const b = parts(end);
  if (start === end) return `${a.month}월 ${a.day}일 하루`;
  return `${a.month}월 ${a.day}일부터 ${a.month === b.month ? '' : `${b.month}월 `}${b.day}일까지`;
}

const eachDay = (start: DateString, end: DateString) => (start === end ? `${rangeText(start, end)}만 열려요.` : `${rangeText(start, end)} 하루에 한 칸씩 열려요.`);

export function CalendarHead({ theme, device, start, end }: { theme: Theme; device: Device; start: DateString; end: DateString }) {
  const height = headHeight(theme, device);
  if (theme === 'christmas') {
    return (
      <div style={{ height, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ fontFamily: FONT.elite, fontSize: 12, lineHeight: '16px', letterSpacing: 2, color: '#FFE9C7' }}>ADVENT CALENDAR</div>
        <h1 style={{ margin: 0, fontFamily: FONT.eliteBatang, fontSize: 30, lineHeight: '36px', fontWeight: 400 }}>Merry Christmas</h1>
        <p style={{ margin: 0, fontSize: 14, lineHeight: '20px' }}>{eachDay(start, end)}</p>
      </div>
    );
  }
  if (device === 'desktop') {
    return (
      <div style={{ height, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ fontSize: 12, lineHeight: '16px', letterSpacing: 6, color: GOLD }}>謹賀新年</div>
        <h1 style={{ margin: 0, fontSize: 36, fontWeight: 300, lineHeight: '44px', letterSpacing: -1 }}>2027 丁未年</h1>
        <p style={{ margin: 0, fontSize: 14, lineHeight: '20px' }}>{eachDay(start, end)}</p>
      </div>
    );
  }
  return (
    <div style={{ height, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 12, lineHeight: '16px', letterSpacing: 6, color: GOLD }}>謹賀新年</div>
          <h1 style={{ margin: 0, fontSize: 72, lineHeight: '72px', fontWeight: 300, letterSpacing: -2 }}>2027</h1>
          <div style={{ fontSize: 15, fontWeight: 700, lineHeight: '22px' }}>丁未年, 붉은 양의 해</div>
        </div>
        <div style={{ width: 112, height: 112, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 78, height: 78, background: IV, transform: 'rotate(45deg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ transform: 'rotate(-45deg)', display: 'flex' }}>
              <Sheep width={58} body={RED} face={INK} label="양" />
            </div>
          </div>
        </div>
      </div>
      {device === 'tablet' && <p style={{ margin: 0, fontSize: 14, lineHeight: '20px' }}>{eachDay(start, end)}</p>}
    </div>
  );
}

/** 열린 칸 수와 막대 */
export function Progress({ theme, device, open, total, start, end }: { theme: Theme; device: Device; open: number; total: number; start: DateString; end: DateString }) {
  const ratio = total ? Math.round((open / total) * 100) : 0;
  if (theme === 'christmas') {
    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, lineHeight: '16px' }}>
          <span>열린 칸</span>
          <span style={{ fontFamily: FONT.elite }}>
            {open} / {total}
          </span>
        </div>
        <div style={{ height: 6, borderRadius: 3, background: '#7E1118' }}>
          <div style={{ width: `${ratio}%`, height: 6, borderRadius: 3, background: '#FFE9C7' }} />
        </div>
      </>
    );
  }
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, lineHeight: '16px' }}>
        {device === 'phone' ? (
          <>
            <span>{start === end ? rangeText(start, end) : `${rangeText(start, end)} 하루에 한 칸씩`}</span>
            <span>
              {open} / {total} 열림
            </span>
          </>
        ) : (
          <>
            <span>열린 칸</span>
            <span>
              {open} / {total}
            </span>
          </>
        )}
      </div>
      <div style={{ height: 4, background: '#5E0C0F' }}>
        <div style={{ width: `${ratio}%`, height: 4, background: GOLD }} />
      </div>
    </>
  );
}

const GiftBox = ({ ribbon }: { ribbon: string }) => (
  <svg viewBox="0 0 60 60" width="44" height="44" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M12 26h36v26H12z" fill="#C23B34" />
    <path d="M9 18h42v9H9z" fill="#9E2A26" />
    <path d="M27 18h6v34h-6z" fill={ribbon} />
    <path d="M30 18c-8-12-18-4-10 0zM30 18c8-12 18-4 10 0z" fill="#3F6B4F" />
  </svg>
);

const Knot = ({ color }: { color: string }) => (
  <svg viewBox="0 0 60 60" width="40" height="40" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M30 30c-14-10-24-2-18 6s14 2 18-6zM30 30c14-10 24-2 18 6s-14 2-18-6zM30 30c-8-14-6-26 0-26s8 12 0 26z" fill="none" stroke={color} strokeWidth="3" />
    <path d="M27 34l-3 22M33 34l3 22" stroke={color} strokeWidth="3" strokeLinecap="round" />
    <circle cx="30" cy="31" r="5.5" fill={color} />
  </svg>
);

type BandProps = {
  theme: Theme;
  /** locked: 아직 못 여는 선물, open: 열린 선물, empty: 편집 화면에서 아직 넣지 않은 선물, filled: 편집 화면에서 넣어 둔 선물 */
  state: 'locked' | 'open' | 'empty' | 'filled';
  text: string;
  /** 컴퓨터에서는 480px로 가운데에 놓는다 */
  width?: number;
  onClick?: () => void;
  label?: string;
};

/** 마지막 선물 띠 */
export function GiftBand({ theme, state, text, width, onClick, label }: BandProps) {
  const x = theme === 'christmas';
  const open = state === 'open';
  const gray = state === 'empty';
  const right =
    state === 'locked' ? (
      <LockIcon size={22} />
    ) : state === 'open' ? (
      <div aria-hidden="true" style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', background: x ? '#C8372D' : IV, color: x ? '#FBF3E1' : RED, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ChevronIcon size={18} width={2.4} />
      </div>
    ) : state === 'empty' ? (
      <PlusIcon size={22} width={2.4} />
    ) : (
      <ChevronIcon size={22} />
    );
  const outer: CSSProperties = x
    ? {
        height: 80,
        padding: 6,
        borderRadius: 6,
        background: open ? 'repeating-linear-gradient(135deg, #C8372D 0 10px, #FBF3E1 10px 16px, #2F6B4F 16px 26px, #FBF3E1 26px 32px)' : 'repeating-linear-gradient(135deg, #FBE8D2 0 10px, #F2828B 10px 20px)',
        boxShadow: open ? '0 5px 12px rgba(60,0,0,.55)' : '0 2px 4px rgba(70,0,0,.4)',
        transform: open ? 'rotate(-1.5deg)' : undefined,
      }
    : {
        height: 76,
        padding: 5,
        borderRadius: 3,
        background: open ? RED : IV,
        boxShadow: open ? `0 0 0 2px ${GOLD}, 0 6px 14px rgba(20,0,0,.6)` : '0 2px 5px rgba(30,0,0,.4)',
      };
  const inner: CSSProperties = x
    ? { height: '100%', padding: open ? '0 12px 0 16px' : '0 16px', background: '#FBF6EA', display: 'flex', alignItems: 'center', gap: 14, color: '#4A2A20' }
    : { height: '100%', padding: open ? '0 12px 0 14px' : '0 14px', border: `1px solid ${open ? GOLD : RED}`, display: 'flex', alignItems: 'center', gap: 14, color: open ? IV : INK };
  const body = (
    <div style={inner}>
      {x ? <GiftBox ribbon="#E3A93B" /> : <Knot color={open ? GOLD : RED} />}
      <div style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2, textAlign: 'left' }}>
        {x && (
          <div style={{ fontFamily: FONT.elite, fontSize: 11, letterSpacing: 1.5, lineHeight: '14px', color: open ? '#C8372D' : undefined }}>{open ? 'LAST GIFT · OPEN' : 'LAST GIFT'}</div>
        )}
        <div style={x ? { fontSize: 16, fontWeight: 700, lineHeight: '21px' } : { fontSize: 17, fontWeight: 900, lineHeight: '22px' }}>{open ? '마지막 선물이 열렸어요' : '마지막 선물'}</div>
        <div style={x ? { fontSize: 12, lineHeight: '16px' } : { fontSize: 13, lineHeight: '18px', color: open ? GOLD : undefined }}>{text}</div>
      </div>
      {right}
    </div>
  );
  const box: CSSProperties = { ...outer, display: 'block', width: width ?? '100%', maxWidth: '100%', alignSelf: width ? 'center' : undefined, flexShrink: 0, border: 'none', textDecoration: 'none', filter: gray ? GRAY : undefined, opacity: gray ? 0.88 : undefined, fontFamily: x ? FONT.batang : FONT.serif };
  return onClick ? (
    <button type="button" onClick={onClick} aria-label={label} style={box}>
      {body}
    </button>
  ) : (
    <div style={box}>{body}</div>
  );
}

/** 받는 사람 화면 맨 아래의 "나도 만들기" */
export function MakeLink({ color, style }: { color: string; style?: CSSProperties }) {
  return (
    <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 2, height: 44, margin: '-8px 0', padding: '0 12px', fontSize: 13, lineHeight: '18px', color, textDecoration: 'underline', textUnderlineOffset: 3, ...style }}>
      나도 만들기
      <ChevronIcon size={14} />
    </Link>
  );
}
