'use client';

// 일회성 엽서의 봉투. 누르면 덮개가 넘어가고 엽서가 올라온다. 움직임은 globals.css의 "봉투 열기"에 있다.
// 봉투와 안내 문구는 390x844 좌표로 그려 두고, 바깥에서 화면에 맞게 배율을 건다. 배경 장식은 화면 전체에 편다.
import type { CSSProperties, ReactNode } from 'react';
import { FONT } from '@/themes/tokens';
import type { Theme } from '@/types/mail';

export type EnvelopeProps = {
  theme: Theme;
  onOpen: () => void;
  /** 엽서에 적은 날짜. 소인과 꺼내지는 엽서에 적힌다 */
  mon: string;
  day: number;
  /** 꺼내지는 엽서 머리말의 오른쪽 글 */
  dateText: string;
  photoUrl: string | null;
};

/** 봉투에서 엽서가 올라오는 높이와, 화면 가운데에 맞출 내용의 세로 범위 */
export const ENVELOPE = {
  christmas: { rise: 176, top: 150, bottom: 710, range: 600 },
  'sheep-2027': { rise: 160, top: 50, bottom: 710, range: 660 },
} as const;

const CREAM = '#FBF3E1';

function Flake({ size, style }: { size: number; style: CSSProperties }) {
  return (
    <svg viewBox="-12 -12 24 24" width={size} height={size} fill="none" stroke={CREAM} strokeWidth="1.1" strokeLinecap="round" aria-hidden="true" style={style}>
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d="M0 -10V10M0 -6.5L-2.6 -9M0 -6.5L2.6 -9M0 6.5L-2.6 9M0 6.5L2.6 9" />
        </g>
      ))}
    </svg>
  );
}

const GOLD = '#E0BC78';
const GOLD_TEXT = '#F0D9A8';
const SHEEP_BG = '#7A1315';
const PILLS = (
  <>
    <rect x="16" y="0" width="38" height="12" rx="6" />
    <rect x="0" y="9" width="66" height="12" rx="6" />
    <rect x="22" y="18" width="32" height="12" rx="6" />
  </>
);

function Cloud({ width }: { width: number }) {
  return (
    <svg viewBox="0 0 66 30" width={width} height={Math.round((width * 30) / 66)} fill={GOLD} aria-hidden="true" style={{ display: 'block' }}>
      {PILLS}
    </svg>
  );
}

/** 배경용 구름. 굵은 선을 그린 뒤 같은 모양을 배경색으로 덮어 바깥 선만 남긴다 */
function LineCloud({ width, flip, style }: { width: number; flip?: boolean; style: CSSProperties }) {
  return (
    <svg viewBox="-2 -2 70 34" width={width} height={Math.round((width * 34) / 70)} aria-hidden="true" style={{ position: 'absolute', opacity: 0.7, transform: flip ? 'scaleX(-1)' : undefined, ...style }}>
      <g fill="none" stroke={GOLD} strokeWidth="2.4">
        {PILLS}
      </g>
      <g fill={SHEEP_BG}>{PILLS}</g>
    </svg>
  );
}

const pos = (x: number, y: number): CSSProperties => ({ position: 'absolute', left: `${(x / 390) * 100}%`, top: `${(y / 844) * 100}%` });

/** 화면 전체에 펴는 배경 장식. k는 넓은 화면에서 장식을 키우는 배율이다 */
export function EnvelopeDecor({ theme, k }: { theme: Theme; k: number }) {
  if (theme === 'christmas') {
    const sky: [number, number, number, number][] = [[34, 92, 42, 0.4], [300, 148, 26, 0.5], [176, 226, 16, 0.45], [352, 276, 14, 0.5], [14, 286, 20, 0.4], [326, 592, 22, 0.45], [28, 738, 30, 0.4], [252, 762, 44, 0.35], [150, 800, 14, 0.5]];
    return (
      <>
        {sky.map(([x, y, size, opacity]) => (
          <Flake key={`${x}-${y}`} size={Math.round(size * k)} style={{ ...pos(x, y), opacity }} />
        ))}
      </>
    );
  }
  const clouds: [number, number, number, boolean][] = [[28, 70, 72, false], [292, 122, 56, true], [12, 412, 58, true], [34, 742, 60, false], [290, 780, 48, true]];
  return (
    <>
      {clouds.map(([x, y, w, flip]) => (
        <LineCloud key={`${x}-${y}`} width={Math.round(w * k)} flip={flip} style={pos(x, y)} />
      ))}
    </>
  );
}

function MiniStamp({ x, y, w, h, deg, bg, children }: { x: number; y: number; w: number; h: number; deg: number; bg: string; children: ReactNode }) {
  return (
    <span aria-hidden="true" style={{ position: 'absolute', left: x, top: y, width: w, height: h, zIndex: 6, transform: `rotate(${deg}deg)`, filter: 'drop-shadow(0 1px 2px rgba(40,0,0,.45))' }}>
      <span className="ministamp" style={{ display: 'block', height: '100%', padding: 6, background: '#FFFFFF' }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: bg }}>{children}</span>
      </span>
    </span>
  );
}

const photoFill = (url: string | null, slot: string): CSSProperties => (url ? { backgroundColor: slot, backgroundImage: `url("${url}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: slot });

function XmasEnvelope({ onOpen, mon, day, dateText, photoUrl }: EnvelopeProps) {
  const LINING = 'repeating-linear-gradient(135deg, #C8372D 0 10px, #FBF3E1 10px 17px, #2F6B4F 17px 27px, #FBF3E1 27px 34px)';
  const EDGE = 'repeating-linear-gradient(135deg, #FBF3E1 0 9px, rgba(251,243,225,0) 9px 15px, #F4A9A6 15px 24px, rgba(251,243,225,0) 24px 30px)';
  const FLAP = 'M0 0H320L174 122Q160 133 146 122Z';
  const POCKET = 'M0 0L160 112L320 0V214Q320 220 314 220H6Q0 220 0 214Z';
  const clip = (d: string): CSSProperties => ({ WebkitClipPath: `path('${d}')`, clipPath: `path('${d}')` });
  const fill: CSSProperties = { position: 'absolute', left: 0, top: 0, width: 320, height: 220 };
  const frame = 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)';
  return (
    <>
      <button type="button" className="env" onClick={onOpen} aria-label="봉투 열기" style={{ position: 'absolute', left: 35, top: 340, width: 320, height: 220, padding: 0, border: 'none', background: 'none', transform: 'rotate(-3deg)', filter: 'drop-shadow(0 8px 12px rgba(40,0,0,.45))', ['--rise' as string]: '176px' }}>
        <span style={{ ...fill, borderRadius: 6, background: LINING }} />
        <span style={{ ...fill, borderRadius: 6, background: 'rgba(60,8,10,.28)' }} />
        <span style={{ position: 'absolute', left: 0, top: -260, width: 320, height: 474, zIndex: 2, overflow: 'hidden' }}>
          <span className="mini" style={{ position: 'absolute', left: 18, top: 272, width: 284, height: 320, filter: 'drop-shadow(0 -2px 4px rgba(40,0,0,.3))' }}>
            <span className="stamp" style={{ display: 'block', height: '100%', padding: 12, background: '#FBF3E1', color: '#3A211C' }}>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 8, height: '100%', padding: 10, border: '1.5px solid #C8372D' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONT.elite, fontSize: 11, lineHeight: '14px', letterSpacing: 1, color: '#8E2A22' }}>
                  <span>POSTCARD</span>
                  <span>{dateText}</span>
                </span>
                <span style={{ height: 150, flexShrink: 0, ...photoFill(photoUrl, '#DCCBA8') }} />
              </span>
            </span>
          </span>
        </span>
        <span aria-hidden="true" style={{ ...fill, zIndex: 3, ...clip(POCKET) }}>
          <svg viewBox="0 0 320 220" width="320" height="220" style={{ display: 'block' }}>
            <path d="M0 0L160 112L320 0V220H0Z" fill="#B9302A" />
            <path d="M0 220L160 118L320 220Z" fill="#C8372D" />
            <path d="M0 220L160 118L320 220" fill="none" stroke="#7A1418" strokeOpacity=".45" strokeWidth="1.2" />
            <path d="M0 0L160 112L320 0" fill="none" stroke="#7A1418" strokeOpacity=".35" strokeWidth="1" />
          </svg>
          <span style={{ ...fill, padding: 7, background: EDGE, WebkitMask: frame, WebkitMaskComposite: 'xor', mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)' }} />
          <svg viewBox="0 0 112 56" width="112" height="56" fill="none" stroke={CREAM} strokeWidth="1.2" strokeLinecap="round" style={{ position: 'absolute', left: 20, top: 146, transform: 'rotate(-7deg)', opacity: 0.85 }}>
            <circle cx="28" cy="28" r="22" />
            <circle cx="28" cy="28" r="16" />
            <path d="M54 16q5-4 10 0t10 0 10 0 10 0 10 0M55 24q5-4 10 0t10 0 10 0 10 0 9 0M55 32q5-4 10 0t10 0 10 0 10 0 9 0M54 40q5-4 10 0t10 0 10 0 10 0 10 0" />
            <text x="28" y="26" textAnchor="middle" fontFamily={FONT.elite} fontSize="8" letterSpacing=".5" fill={CREAM} stroke="none">
              {mon}
            </text>
            <text x="28" y="37" textAnchor="middle" fontFamily={FONT.elite} fontSize="11" fill={CREAM} stroke="none">
              {day}
            </text>
          </svg>
          <Flake size={22} style={{ position: 'absolute', left: 232, top: 152, opacity: 0.85 }} />
          <Flake size={13} style={{ position: 'absolute', left: 266, top: 180, opacity: 0.85 }} />
          <Flake size={10} style={{ position: 'absolute', left: 216, top: 186, opacity: 0.7 }} />
        </span>
        <span className="flap" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: 320, height: 140 }}>
          <span className="face" style={{ width: 320, height: 140, filter: 'drop-shadow(0 2px 2px rgba(60,0,0,.35))' }}>
            <span style={{ position: 'absolute', left: 0, top: 0, width: 320, height: 140, background: '#D0413A', ...clip(FLAP) }}>
              <span style={{ position: 'absolute', left: 0, top: 0, width: 320, height: 7, background: EDGE }} />
              <span style={{ position: 'absolute', left: 0, top: 16, width: 320, textAlign: 'center', fontFamily: FONT.vibes, fontSize: 28, lineHeight: '36px', color: CREAM }}>Merry Christmas</span>
              <Flake size={12} style={{ position: 'absolute', left: 50, top: 24, opacity: 0.85 }} />
              <Flake size={12} style={{ position: 'absolute', left: 258, top: 24, opacity: 0.85 }} />
              <Flake size={9} style={{ position: 'absolute', left: 155.5, top: 62, opacity: 0.8 }} />
              <svg viewBox="0 0 320 140" width="320" height="140" style={{ position: 'absolute', left: 0, top: 0 }}>
                <path d="M320 0L174 122Q160 133 146 122L0 0" fill="none" stroke={CREAM} strokeOpacity=".35" strokeWidth="1.5" />
              </svg>
            </span>
          </span>
          <span className="face back" style={{ width: 320, height: 140, background: LINING, ...clip(FLAP) }} />
        </span>
        <MiniStamp x={110} y={98} w={50} h={62} deg={-9} bg="#F4A9A6">
          <svg viewBox="0 0 60 60" width="30" height="30">
            <path d="M22 54V22a11 11 0 0 1 22 0v4h-8v-4a3 3 0 0 0-6 0V54z" fill="#C23B34" />
            <path d="M22 32l8-4v5l-8 4zM22 44l8-4v5l-8 4zM36.5 11.5l6 5-2.5 3-6-5z" fill="#FBF6EA" />
          </svg>
        </MiniStamp>
        <MiniStamp x={152} y={104} w={54} h={66} deg={7} bg="#2F6B4F">
          <svg viewBox="0 0 60 60" width="30" height="30">
            <path d="M30 8L42 24H36L46 38H38L50 52H10L22 38H14L24 24H18Z" fill="#FBF3E1" />
            <path d="M26 52h8v6h-8z" fill="#FBF3E1" />
          </svg>
        </MiniStamp>
      </button>
      <div style={{ position: 'absolute', left: 20, top: 628, width: 350, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
        <h1 style={{ margin: 0, fontFamily: FONT.bagel, fontWeight: 400, fontSize: 28, lineHeight: '36px' }}>엽서가 도착했어요</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: '22px' }}>봉투를 누르면 열려요.</p>
      </div>
    </>
  );
}

function Blossom({ cx, cy, k }: { cx: number; cy: number; k: number }) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = ((i * 72 - 90) * Math.PI) / 180;
        return <circle key={i} cx={(cx + Math.cos(a) * 3.4 * k).toFixed(1)} cy={(cy + Math.sin(a) * 3.4 * k).toFixed(1)} r={(2.7 * k).toFixed(1)} fill={GOLD} />;
      })}
      <circle cx={cx} cy={cy} r={(1.3 * k).toFixed(1)} fill="#8E1516" />
    </>
  );
}

function SheepEnvelope({ onOpen, dateText, photoUrl }: EnvelopeProps) {
  const FLAP = 'M0 0H236V36Q236 60 208 62Q188 64 176 78Q158 100 118 102Q78 100 60 78Q48 64 28 62Q0 60 0 36Z';
  const EDGE = 'M236 36Q236 60 208 62Q188 64 176 78Q158 100 118 102Q78 100 60 78Q48 64 28 62Q0 60 0 36';
  return (
    <>
      <button type="button" className="env" onClick={onOpen} aria-label="봉투 열기" style={{ position: 'absolute', left: 77, top: 220, width: 236, height: 372, padding: 0, border: 'none', background: 'none', transform: 'rotate(2deg)', filter: 'drop-shadow(0 8px 12px rgba(20,0,0,.5))', fontFamily: FONT.serif, ['--rise' as string]: '160px' }}>
        <span style={{ position: 'absolute', left: 0, top: 0, width: 236, height: 372, borderRadius: 4, background: '#5E0D10' }} />
        <span className="mini" style={{ position: 'absolute', left: 16, top: 16, width: 204, height: 340, zIndex: 2, filter: 'drop-shadow(0 -2px 4px rgba(20,0,0,.35))' }}>
          <span className="notch" style={{ display: 'block', height: '100%', padding: 7, background: '#F4EDE0', color: '#2A1A17' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%', padding: 10, border: '1px solid #B5201F' }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 500, lineHeight: '14px', letterSpacing: 2, color: '#B5201F' }}>
                <span>謹賀新年</span>
                <span>{dateText}</span>
              </span>
              <span style={{ flexGrow: 1, ...photoFill(photoUrl, '#D9CDB9') }} />
            </span>
          </span>
        </span>
        <span style={{ position: 'absolute', left: 0, top: 0, width: 236, height: 372, zIndex: 3, borderRadius: 4, overflow: 'hidden', background: '#B5201F' }}>
          <svg viewBox="0 0 236 372" width="236" height="372" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d="M22 12H214A10 10 0 0 0 224 22V350A10 10 0 0 0 214 360H22A10 10 0 0 0 12 350V22A10 10 0 0 0 22 12Z" fill="none" stroke={GOLD} strokeWidth="1" />
            <path d="M92 302H110M126 302H144" stroke={GOLD} strokeWidth="1" />
            <path d="M118 297L123 302L118 307L113 302Z" fill={GOLD} />
          </svg>
          <span aria-hidden="true" style={{ position: 'absolute', left: 28, top: 148 }}>
            <Cloud width={58} />
          </span>
          <span aria-hidden="true" style={{ position: 'absolute', left: 154, top: 186, transform: 'scaleX(-1)' }}>
            <Cloud width={50} />
          </span>
          <span style={{ position: 'absolute', left: 0, top: 248, width: 236, paddingLeft: 8, textAlign: 'center', fontSize: 20, fontWeight: 900, lineHeight: '28px', letterSpacing: 8, color: GOLD_TEXT }}>謹賀新年</span>
          <span style={{ position: 'absolute', left: 0, top: 320, width: 236, paddingLeft: 3, textAlign: 'center', fontSize: 11, fontWeight: 700, lineHeight: '16px', letterSpacing: 3, color: GOLD_TEXT }}>丁未年 元旦</span>
        </span>
        <span className="flap" style={{ position: 'absolute', left: 0, top: 0, width: 236, height: 104 }}>
          <svg className="face" viewBox="0 0 236 210" width="236" height="210" aria-hidden="true" style={{ overflow: 'visible', filter: 'drop-shadow(0 2px 2px rgba(40,0,0,.4))' }}>
            <path d={FLAP} fill="#C42725" />
            <path d="M236 12C214 15 196 20 180 33M205 20C200 29 198 36 199 46M222 14C220 22 222 28 226 33" fill="none" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" />
            <Blossom cx={178} cy={35} k={1.25} />
            <Blossom cx={199} cy={48} k={0.95} />
            <Blossom cx={227} cy={35} k={0.8} />
            <circle cx="212" cy="17" r="2" fill={GOLD} />
            <circle cx="192" cy="24" r="1.6" fill={GOLD} />
            <path d="M0 16C12 17 22 20 30 27" fill="none" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" />
            <Blossom cx={32} cy={29} k={0.95} />
            <circle cx="16" cy="18" r="1.8" fill={GOLD} />
            <circle cx="48" cy="40" r="1.4" fill={GOLD} />
            <circle cx="57" cy="30" r="1.1" fill={GOLD} />
            <path d={EDGE} fill="none" stroke={GOLD} strokeWidth="1.5" />
            <path d={EDGE} transform="translate(0 -6)" fill="none" stroke={GOLD} strokeOpacity=".6" strokeWidth=".8" />
            <path d="M118 124V141" stroke={GOLD} strokeWidth="1.5" />
            <circle cx="118" cy="145" r="4.5" fill="#F4EDE0" />
            <rect x="112" y="150" width="12" height="9" rx="2" fill={GOLD} />
            <rect x="112.5" y="161" width="11" height="44" fill={GOLD} />
            <path d="M115.2 161V205M118 161V205M120.8 161V205" stroke="#A8823E" strokeWidth=".8" />
            <circle cx="118" cy="100" r="25" fill={GOLD} />
            <circle cx="118" cy="100" r="20.5" fill="none" stroke="#8E1516" strokeOpacity=".55" strokeWidth=".8" />
            <text x="118" y="110" textAnchor="middle" fontFamily={FONT.serif} fontWeight="900" fontSize="27" fill="#8E1516">
              福
            </text>
          </svg>
          <svg className="face back" viewBox="0 0 236 104" width="236" height="104" aria-hidden="true">
            <path d={FLAP} fill="#EADFC9" />
            <path d={EDGE} fill="none" stroke={GOLD} strokeWidth="1.5" />
          </svg>
        </span>
      </button>
      <div style={{ position: 'absolute', left: 20, top: 626, width: 350, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
        <h1 style={{ margin: 0, fontWeight: 900, fontSize: 26, lineHeight: '36px', letterSpacing: -1 }}>연하장이 도착했어요</h1>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 500, lineHeight: '22px' }}>봉투를 누르면 열려요.</p>
      </div>
    </>
  );
}

/** 390x844 좌표로 그린 봉투와 안내 문구 */
export function Envelope(props: EnvelopeProps) {
  return props.theme === 'christmas' ? <XmasEnvelope {...props} /> : <SheepEnvelope {...props} />;
}
