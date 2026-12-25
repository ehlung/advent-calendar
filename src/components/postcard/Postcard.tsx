'use client';

// 받는 사람이 보는 엽서. LP판 뒤에서 엽서가 올라와 있고, 재생하면 판이 돌면서 조금 더 올라온다.
// CardStage는 폰과 아이패드용(세로), DeskStage는 컴퓨터용(음반 커버와 꺼낸 엽서)이다.
// 엽서 쓰기 화면의 미리 보기도 이 컴포넌트를 쓴다.
import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import { clock, type Player } from '@/components/player/usePreview';
import { NextIcon, PauseIcon, PlayIcon, PrevIcon } from '@/components/ui/icons';
import { graphemes } from '@/lib/text';
import { SKINS } from '@/themes/christmas/icons';
import { XmasIcon } from '@/themes/christmas/Stamp';
import { Bok } from '@/themes/sheep-2027/Tile';
import { FONT } from '@/themes/tokens';
import type { Theme } from '@/types/mail';

/** 가로세로 크기는 사진 자리의 높이를 정할 때 쓴다. 없으면 정해진 높이의 자리에 넣는다 */
export type CardPhoto = { url: string; width?: number; height?: number };

export type CardView = {
  title: string;
  letter: string;
  photos: CardPhoto[];
  song: { title: string; artist: string; storeUrl: string | null } | null;
};

export type CardNav = { onPrev?: () => void; onNext?: () => void };

export type CardProps = {
  theme: Theme;
  card: CardView;
  /** 엽서 맨 위 왼쪽과 오른쪽에 적는 글 */
  headLeft: string;
  headRight: string;
  /** 크리스마스 엽서의 소인 */
  postmark: { mon: string; day: number };
  /** 크리스마스 엽서의 우표 종류. 캘린더 칸의 우표와 같은 번호다 */
  stamp: number;
  player: Player | null;
  /** 캘린더에서 열었을 때만 준다. 일회성 엽서에는 이전, 다음 단추가 없다 */
  nav?: CardNav;
};

const SKIN = {
  christmas: { paper: '#FBF3E1', ink: '#3A211C', accent: '#C8372D', sub: '#6B4A36', bar: '#E6D5B5', slot: '#DCCBA8', head: '#8E2A22', hole: '#9E1C22', label: '#2F6B4F' },
  'sheep-2027': { paper: '#F4EDE0', ink: '#2A1A17', accent: '#B5201F', sub: '#5A423B', bar: '#DCCFBB', slot: '#D9CCB8', head: '#B5201F', hole: '#7A1315', label: '#B5201F' },
} as const;

/** LP판 */
export function Disc({ theme, size, spinning, lift, style }: { theme: Theme; size: number; spinning: boolean; lift: number; style?: CSSProperties }) {
  const x = theme === 'christmas';
  const s = SKIN[theme];
  return (
    <div className="disc" aria-hidden="true" style={{ position: 'absolute', width: size, height: size, transform: `translateY(${spinning ? -lift : 0}px)`, ...style }}>
      <div
        className={spinning ? 'spin' : undefined}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: x
            ? 'conic-gradient(from 0deg, rgba(255,255,255,0) 0 8%, rgba(255,255,255,.24) 14%, rgba(255,255,255,0) 22% 55%, rgba(255,255,255,.17) 62%, rgba(255,255,255,0) 70%), repeating-radial-gradient(circle, #141212 0 2px, #272222 2px 3.5px)'
            : 'conic-gradient(from 0deg, rgba(255,255,255,0) 0 8%, rgba(255,255,255,.55) 14%, rgba(255,255,255,0) 22% 55%, rgba(255,255,255,.4) 62%, rgba(255,255,255,0) 70%), repeating-radial-gradient(circle, #E9DFCE 0 2px, #D8CCB8 2px 3.5px)',
          boxShadow: x ? '0 4px 14px rgba(40,0,0,.5)' : '0 4px 14px rgba(20,0,0,.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ position: 'relative', width: 100, height: 100, borderRadius: '50%', background: s.label }}>
          {x ? (
            <svg viewBox="0 0 60 60" width="36" height="36" style={{ position: 'absolute', left: 32, top: 6 }}>
              <path d="M30 8L42 24H36L46 38H38L50 52H10L22 38H14L24 24H18Z" fill="#FBF3E1" />
              <path d="M26 52h8v6h-8z" fill="#FBF3E1" />
            </svg>
          ) : (
            <div style={{ position: 'absolute', left: 0, right: 0, top: 8, textAlign: 'center', fontFamily: FONT.serif, fontSize: 24, fontWeight: 900, lineHeight: '28px', color: '#F4EDE0' }}>福</div>
          )}
          <div style={{ position: 'absolute', left: 45, top: 45, width: 10, height: 10, borderRadius: '50%', background: s.hole }} />
        </div>
      </div>
    </div>
  );
}

/**
 * 사진 자리. 사진은 잘라 내지 않고 전체가 보이게 넣는다. 자리와 비율이 다르면 남는 쪽이 비고, 그 자리는 종이 색 그대로다.
 * 여러 장이면 왼쪽과 오른쪽 절반을 눌러 넘기고, 아래 점으로 몇 번째인지 알려 준다.
 */
export function Photos({ photos, slot, ink, style }: { photos: { url: string }[]; slot: string; ink: string; style?: CSSProperties }) {
  const [at, setAt] = useState(0);
  const n = photos.length;
  const i = Math.min(at, Math.max(n - 1, 0));
  if (n === 0) {
    return <div style={{ position: 'relative', overflow: 'hidden', background: slot, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: ink, ...style }}>사진</div>;
  }
  return (
    <div role={n > 1 ? 'group' : undefined} aria-roledescription={n > 1 ? '슬라이드' : undefined} aria-label={n > 1 ? `사진 ${n}장 가운데 ${i + 1}번째` : undefined} style={{ position: 'relative', overflow: 'hidden', ...style }}>
      <div className="track" style={{ display: 'flex', width: `${n * 100}%`, height: '100%', transform: `translateX(${(-i * 100) / n}%)` }}>
        {photos.map((p, k) => (
          // eslint-disable-next-line @next/next/no-img-element -- 사진은 저장소에서 바로 내려온다. 브라우저가 이미 줄여서 올린 파일이다.
          <img key={p.url} src={p.url} alt="" draggable={false} decoding="async" fetchPriority={k === i ? 'high' : 'low'} style={{ width: `${100 / n}%`, height: '100%', flexShrink: 0, objectFit: 'contain' }} />
        ))}
      </div>
      {n > 1 && (
        <>
          <button type="button" onClick={() => setAt(Math.max(0, i - 1))} aria-label="이전 사진" disabled={i === 0} style={{ position: 'absolute', left: 0, top: 0, width: '50%', height: '100%', padding: 0, border: 'none', background: 'none' }} />
          <button type="button" onClick={() => setAt(Math.min(n - 1, i + 1))} aria-label="다음 사진" disabled={i === n - 1} style={{ position: 'absolute', right: 0, top: 0, width: '50%', height: '100%', padding: 0, border: 'none', background: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 8, display: 'flex', justifyContent: 'center', gap: 6, pointerEvents: 'none' }}>
            {photos.map((p, k) => (
              <span key={p.url} className={k === i ? 'pd on' : 'pd'} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * 크리스마스 엽서의 장식: 작은 우표와 소인. 우표는 캘린더에서 그 칸에 그린 우표와 같은 색, 같은 그림이다.
 * 폰과 아이패드에서는 엽서 오른쪽 위(머리말 줄)에 조금 줄여서 놓고, 컴퓨터에서는 제목 옆에 둔다.
 */
function XmasDeco({ mon, day, stamp, scale = 1 }: { mon: string; day: number; stamp: number; scale?: number }) {
  const ink = '#3A211C';
  const skin = SKINS[stamp % SKINS.length];
  return (
    <div aria-hidden="true" style={{ position: 'relative', flexShrink: 0, width: 96 * scale, height: 56 * scale }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 96, height: 56, transform: scale === 1 ? undefined : `scale(${scale})`, transformOrigin: '0 0' }}>
        <div style={{ position: 'absolute', right: 4, top: -2, width: 48, height: 60, transform: 'rotate(6deg)', filter: 'drop-shadow(0 1px 1.5px rgba(58,33,28,.35))' }}>
          <div className="ministamp" style={{ height: '100%', padding: 6, background: '#FFFFFF' }}>
            <div style={{ height: '100%', background: skin.panel, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <XmasIcon name={skin.icon} size={32} />
            </div>
          </div>
        </div>
        <svg viewBox="0 0 96 56" width="96" height="56" fill="none" stroke={ink} strokeWidth="1.2" style={{ position: 'absolute', left: 0, top: 0, opacity: 0.6 }}>
          <circle cx="24" cy="28" r="21" />
          <circle cx="24" cy="28" r="15" />
          <path d="M46 17q5-4 10 0t10 0 10 0 10 0 10 0M47 24q5-4 10 0t10 0 10 0 10 0 9 0M47 32q5-4 10 0t10 0 10 0 10 0 9 0M46 39q5-4 10 0t10 0 10 0 10 0 10 0" />
          <text x="24" y="26" textAnchor="middle" fontFamily={FONT.elite} fontSize="8" letterSpacing=".5" fill={ink} stroke="none">
            {mon}
          </text>
          <text x="24" y="37" textAnchor="middle" fontFamily={FONT.elite} fontSize="11" fill={ink} stroke="none">
            {day}
          </text>
        </svg>
      </div>
    </div>
  );
}

function Seek({ theme, player }: { theme: Theme; player: Player | null }) {
  const s = SKIN[theme];
  const x = theme === 'christmas';
  const ratio = player && player.duration > 0 ? Math.min(player.time / player.duration, 1) : 0;
  const h = x ? 4 : 3;
  const knob = x ? 14 : 13;
  return (
    <div
      role="slider"
      tabIndex={player ? 0 : -1}
      aria-label="재생 위치"
      aria-valuemin={0}
      aria-valuemax={Math.round(player?.duration ?? 30)}
      aria-valuenow={Math.round(player?.time ?? 0)}
      onClick={(e) => {
        if (!player) return;
        const box = e.currentTarget.getBoundingClientRect();
        player.seek((e.clientX - box.left) / box.width);
      }}
      onKeyDown={(e) => {
        if (!player) return;
        if (e.key === 'ArrowRight') player.seek((player.time + 5) / player.duration);
        if (e.key === 'ArrowLeft') player.seek((player.time - 5) / player.duration);
      }}
      style={{ height: 14, display: 'flex', alignItems: 'center', cursor: player ? 'pointer' : undefined }}
    >
      <div style={{ position: 'relative', flexGrow: 1, height: h, borderRadius: x ? 2 : 0, background: s.bar }}>
        <div style={{ width: `${ratio * 100}%`, height: h, borderRadius: x ? 2 : 0, background: s.accent }} />
        <div style={{ position: 'absolute', left: `${ratio * 100}%`, top: -5, width: knob, height: knob, marginLeft: -knob / 2, borderRadius: '50%', background: s.accent }} />
      </div>
    </div>
  );
}

function SongLine({ theme, card, player, size }: { theme: Theme; card: CardView; player: Player | null; size: number }) {
  const s = SKIN[theme];
  const x = theme === 'christmas';
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, height: size + 5 }}>
      <div style={{ minWidth: 0, fontSize: size, lineHeight: `${size + 5}px`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        <span style={{ fontWeight: x ? undefined : 700 }}>{card.song?.title ?? '노래 제목'}</span>
        <span style={{ color: x ? s.sub : undefined }}> · {card.song?.artist ?? '가수 이름'}</span>
      </div>
      <div style={{ flexShrink: 0, fontFamily: x ? FONT.elite : undefined, fontSize: 11, letterSpacing: x ? undefined : 1, color: s.sub }}>
        {clock(player?.time ?? 0)} / {clock(player?.duration ?? 30)}
      </div>
    </div>
  );
}

function Buttons({ theme, player, nav }: { theme: Theme; player: Player | null; nav?: CardNav }) {
  const s = SKIN[theme];
  const side: CSSProperties = { width: 44, height: 44, padding: 0, border: 'none', background: 'none', color: s.ink, display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return (
    <>
      {nav && (
        <button type="button" onClick={nav.onPrev} disabled={!nav.onPrev} aria-label={nav.onPrev ? '이전 엽서' : '이전 엽서 (없음)'} style={{ ...side, opacity: nav.onPrev ? 1 : 0.35 }}>
          <PrevIcon />
        </button>
      )}
      <button type="button" onClick={player?.toggle} aria-label={player?.playing ? '일시정지' : '재생'} style={{ width: 52, height: 52, flexShrink: 0, padding: 0, border: 'none', borderRadius: '50%', background: s.accent, color: s.paper, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {player?.playing ? <PauseIcon /> : <PlayIcon />}
      </button>
      {nav && (
        <button type="button" onClick={nav.onNext} disabled={!nav.onNext} aria-label={nav.onNext ? '다음 엽서' : '다음 엽서 (아직 없음)'} style={{ ...side, opacity: nav.onNext ? 1 : 0.35 }}>
          <NextIcon />
        </button>
      )}
    </>
  );
}

/**
 * Apple Music 배지와 미리듣기 출처. 배지는 재생 단추 아래에 16px 높이로 작게 둔다.
 * 그림은 Apple 마케팅 도구가 주는 한국어 "Listen on Apple Music" 배지를 고치지 않고 쓴다 (public/badges).
 */
function Credit({ theme, card, column }: { theme: Theme; card: CardView; column?: boolean }) {
  const s = SKIN[theme];
  const url = card.song?.storeUrl;
  const badge = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/badges/apple-music-ko.svg" alt={url ? '' : 'Apple Music'} width={56} height={16} style={{ display: 'block', height: 16, width: 'auto' }} />
  );
  return (
    <div style={column ? { flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5 } : { height: 18, marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Apple Music에서 전체 곡 듣기" style={{ flexShrink: 0, display: 'block' }}>
          {badge}
        </a>
      ) : (
        <span style={{ flexShrink: 0 }}>{badge}</span>
      )}
      <span style={{ fontSize: 10, lineHeight: '12px', color: s.sub, whiteSpace: 'nowrap' }}>미리듣기 제공: iTunes</span>
    </div>
  );
}

function Letter({ theme, text, size, lineHeight }: { theme: Theme; text: string; size: number; lineHeight: number }) {
  return (
    <div className={`scroll-${theme}`} tabIndex={0} style={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto', paddingRight: 12 }}>
      <p className="user-text" style={{ margin: 0, fontSize: size, fontWeight: theme === 'christmas' ? undefined : 500, lineHeight: `${lineHeight}px`, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{text}</p>
    </div>
  );
}

/**
 * 제목. 두 줄까지 쓴다. 낱말 사이에서 줄을 바꾸고, 한 줄보다 긴 낱말만 중간에서 끊는다.
 * 글자 수 제한(src/lib/text.ts)은 가장 좁은 자리에서도 두 줄에 들어가게 잡았다. 넘치면 둘째 줄 끝을 줄인다.
 */
/** 가장 좁은 제목 자리(붉은 양 폰)에서 한 줄에 들어가는 글자 수 */
const TITLE_LINE = 9;

/**
 * 제목은 낱말 사이에서만 줄을 바꾼다. 다만 한 줄보다 긴 낱말은 어디서든 끊을 수 있게 해 둔다.
 * 그래야 띄어쓰기 없는 긴 제목이 "열한 자 + 한 자"가 아니라 비슷한 길이의 두 줄로 나뉜다.
 */
function titleParts(text: string): ReactNode {
  return text.split(/(\s+)/).map((word, i) => {
    const chars = graphemes(word);
    if (chars.length < TITLE_LINE || !word.trim()) return word;
    return (
      <Fragment key={i}>
        {chars.map((c, j) => (
          <Fragment key={j}>
            {j > 0 && <wbr />}
            {c}
          </Fragment>
        ))}
      </Fragment>
    );
  });
}

function Title({ theme, text: raw, desk }: { theme: Theme; text: string; desk?: boolean }) {
  const s = SKIN[theme];
  const text = titleParts(raw);
  const two: CSSProperties = { margin: 0, minWidth: 0, color: s.accent, wordBreak: 'keep-all', overflowWrap: 'anywhere', textWrap: 'balance', display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden' };
  return theme === 'christmas' ? (
    <h1 style={{ ...two, fontFamily: FONT.bagel, fontWeight: 400, fontSize: desk ? 36 : 30, lineHeight: desk ? '44px' : '36px' }}>{text}</h1>
  ) : (
    <h1 style={{ ...two, fontWeight: 900, fontSize: desk ? 34 : 28, lineHeight: desk ? '44px' : '36px', letterSpacing: -1 }}>{text}</h1>
  );
}

function Head({ theme, left, right, desk }: { theme: Theme; left: string; right: string; desk?: boolean }) {
  const s = SKIN[theme];
  return theme === 'christmas' ? (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONT.elite, fontSize: 12, lineHeight: '16px', letterSpacing: 1, color: s.head }}>
      <span>{left}</span>
      <span>{right}</span>
    </div>
  ) : (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: desk ? undefined : 500, lineHeight: '16px', letterSpacing: 2, color: s.head }}>
      <span>{left}</span>
      <span>{right}</span>
    </div>
  );
}

/** 종이 한 장. 크리스마스는 우표 톱니, 붉은 양은 모서리를 파낸 연하장이다 */
function Paper({ theme, style, inner, children }: { theme: Theme; style: CSSProperties; inner: CSSProperties; children: ReactNode }) {
  const s = SKIN[theme];
  return theme === 'christmas' ? (
    <div style={{ filter: 'drop-shadow(0 -3px 8px rgba(40,0,0,.35))', ...style }}>
      <div className="stamp" style={{ height: '100%', padding: 14, background: s.paper, color: s.ink }}>
        <div style={{ height: '100%', border: `1.5px solid ${s.accent}`, display: 'flex', flexDirection: 'column', ...inner }}>{children}</div>
      </div>
    </div>
  ) : (
    <div className="notch" style={{ padding: 8, background: s.paper, color: s.ink, ...style }}>
      <div style={{ height: '100%', border: `1px solid ${s.accent}`, display: 'flex', flexDirection: 'column', ...inner }}>{children}</div>
    </div>
  );
}

/** 세로 엽서에서 사진이 쓰는 너비. 종이 350px에서 여백과 테두리를 뺀 값이다 */
const PHOTO_W: Record<Theme, number> = { christmas: 295, 'sheep-2027': 308 };
/** 가장 낮은 무대에서 사진에 주던 높이. 사진 크기를 모를 때와 사진이 없을 때 쓴다 */
const PHOTO_BASE: Record<Theme, number> = { christmas: 110, 'sheep-2027': 126 };

/**
 * 사진 자리의 높이. 너비를 꽉 채웠을 때 사진이 잘리지 않는 높이로 잡는다. 여러 장이면 가장 높은 사진에 맞춘다.
 * 4:3 가로 사진의 높이를 상한으로 둔다. 그보다 세로로 긴 사진은 상한 안에서 전체가 보이게 줄어든다.
 * 무대에 여유(extra)가 있으면 상한을 그만큼 올린다. 사진 크기를 모르면 null이다.
 */
function photoBox(theme: Theme, photos: CardPhoto[], extra = 0): number | null {
  const w = PHOTO_W[theme];
  const tall = photos.flatMap((p) => (p.width && p.height ? [(w * p.height) / p.width] : []));
  if (tall.length === 0 || tall.length < photos.length) return null;
  return Math.round(Math.max(80, Math.min(Math.max(...tall), (w * 3) / 4 + extra)));
}

/** 세로 엽서 무대의 가장 낮은 높이. 사진이 높으면 그만큼 무대도 높아지고, 폰에서 화면보다 길면 스크롤한다 */
export function stageMinH(theme: Theme, photos: CardPhoto[]): number {
  return 580 + Math.max(0, (photoBox(theme, photos) ?? 0) - PHOTO_BASE[theme]);
}

/**
 * 폰과 아이패드의 엽서. 가로 350px, 세로 h(stageMinH~760)인 무대에 그린다. 바깥에서 화면에 맞게 배율을 건다.
 * 무대에 여유가 있으면 LP판이 더 보이고, 사진의 높이 상한이 올라가고, 나머지는 편지 자리가 된다.
 */
export function CardStage({ theme, card, headLeft, headRight, postmark, stamp, player, nav, h }: CardProps & { h: number }) {
  const s = SKIN[theme];
  const x = theme === 'christmas';
  const slack = Math.max(0, h - stageMinH(theme, card.photos));
  const top = Math.round((x ? 40 : 44) + slack / 3);
  const photoH = photoBox(theme, card.photos, slack / 2) ?? Math.round(PHOTO_BASE[theme] + slack / 2);
  return (
    <div style={{ position: 'relative', width: 350, height: h, fontFamily: x ? FONT.dodum : FONT.serif, fontSize: 16, lineHeight: 'normal', textAlign: 'left' }}>
      <Disc theme={theme} size={310} spinning={!!player?.playing} lift={22} style={{ left: 20, top: 0 }} />
      <Paper theme={theme} style={{ position: 'absolute', left: 0, top, width: 350, height: h - top }} inner={{ padding: 12, gap: 12 }}>
        {x ? (
          // 머리말을 두 줄로 쌓고 그 오른쪽에 우표와 소인을 둔다. 실제 엽서에서 우표가 붙는 자리다.
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 48, flexShrink: 0 }}>
            <div style={{ fontFamily: FONT.elite, fontSize: 12, lineHeight: '16px', letterSpacing: 1, color: s.head }}>
              <div>{headLeft}</div>
              <div>{headRight}</div>
            </div>
            <XmasDeco {...postmark} stamp={stamp} scale={0.85} />
          </div>
        ) : (
          <Head theme={theme} left={headLeft} right={headRight} />
        )}
        <Photos photos={card.photos} slot={s.slot} ink={s.ink} style={{ height: photoH }} />
        <div style={{ flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexShrink: 0 }}>
            <Title theme={theme} text={card.title || '엽서 제목'} />
            {!x && <div style={{ flexShrink: 0, fontFamily: FONT.serif }}><Bok size={40} bg={s.accent} color={s.paper} /></div>}
          </div>
          <Letter theme={theme} text={card.letter} size={15} lineHeight={x ? 26 : 27} />
        </div>
        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {!x && <div style={{ height: 1, background: s.accent }} />}
          <SongLine theme={theme} card={card} player={player} size={13} />
          <Seek theme={theme} player={player} />
          <div style={{ display: 'flex', justifyContent: nav ? 'space-between' : 'center', alignItems: 'center', height: 52, padding: '0 28px' }}>
            <Buttons theme={theme} player={player} nav={nav} />
          </div>
          <Credit theme={theme} card={card} />
        </div>
      </Paper>
    </div>
  );
}

/** 컴퓨터의 엽서. 1280x800 무대에 음반 커버(사진), LP판, 커버에서 꺼낸 엽서를 놓는다 */
export function DeskStage({ theme, card, headLeft, headRight, postmark, stamp, player, nav }: CardProps) {
  const s = SKIN[theme];
  const x = theme === 'christmas';
  return (
    <div style={{ position: 'relative', width: 1280, height: 800, fontFamily: x ? FONT.dodum : FONT.serif, fontSize: 16, lineHeight: 'normal', textAlign: 'left' }}>
      <Disc theme={theme} size={440} spinning={!!player?.playing} lift={30} style={{ left: 130, top: 40 }} />
      <Paper theme={theme} style={{ position: 'absolute', left: 570, top: 200, width: 600, height: 460, transform: 'rotate(1.5deg)', filter: x ? 'drop-shadow(0 4px 10px rgba(20,0,0,.45))' : undefined }} inner={{ padding: x ? '16px 28px 14px 48px' : '18px 28px 14px 50px', gap: 10 }}>
        <Head theme={theme} left={headLeft} right={headRight} desk />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: x ? 56 : 52, flexShrink: 0 }}>
          <Title theme={theme} text={card.title || '엽서 제목'} desk />
          {x ? <XmasDeco {...postmark} stamp={stamp} /> : <div style={{ flexShrink: 0 }}><Bok size={46} bg={s.accent} color={s.paper} /></div>}
        </div>
        <Letter theme={theme} text={card.letter} size={16} lineHeight={x ? 28 : 29} />
        <div style={{ height: 1, flexShrink: 0, background: x ? '#E6D5B5' : s.accent }} />
        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 20, height: 52 }}>
          <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Buttons theme={theme} player={player} nav={nav} />
          </div>
          <div style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <SongLine theme={theme} card={card} player={player} size={14} />
            <Seek theme={theme} player={player} />
          </div>
          <Credit theme={theme} card={card} column />
        </div>
      </Paper>
      <div style={{ position: 'absolute', left: 100, top: 180, width: 500, height: 500, padding: 14, background: s.paper, boxShadow: '10px 6px 20px rgba(20,0,0,.5)' }}>
        <Photos photos={card.photos} slot={s.slot} ink={s.ink} style={{ height: '100%' }} />
      </div>
    </div>
  );
}
