// 테마와 화면이 함께 쓰는 색, 글꼴, 배경. 글꼴 변수는 src/app/layout.tsx에서 만든다.
import type { CSSProperties } from 'react';
import type { Theme } from '@/types/mail';

export const FONT = {
  /** 크리스마스 제목 */
  bagel: 'var(--font-bagel), var(--font-dodum), sans-serif',
  /** 본문과 만드는 사람 화면 */
  dodum: 'var(--font-dodum), sans-serif',
  /** 크리스마스 캘린더 본문 */
  batang: 'var(--font-batang), serif',
  /** 타자기 글씨. 숫자와 영문 머리말 */
  elite: 'var(--font-elite), monospace',
  eliteBatang: 'var(--font-elite), var(--font-batang), serif',
  /** 붉은 양 테마 전체 */
  serif: 'var(--font-serif-kr), serif',
  /** 크리스마스 봉투의 필기체 */
  vibes: 'var(--font-vibes), cursive',
} as const;

const snow = (alpha: [number, number, number]): string =>
  `radial-gradient(rgba(255,255,255,${alpha[0]}) 1.5px, transparent 2px), radial-gradient(rgba(255,255,255,${alpha[1]}) 1px, transparent 1.5px)` +
  (alpha[2] ? `, radial-gradient(rgba(255,255,255,${alpha[2]}) 2.2px, transparent 2.8px)` : '');

const WAVE =
  'radial-gradient(circle at 50% 100%, transparent 26px, rgba(255,240,220,.05) 26px 28px, transparent 28px 40px, rgba(255,240,220,.05) 40px 42px, transparent 42px)';

/** 캘린더 화면의 배경 */
export const CALENDAR_BG: Record<Theme, CSSProperties> = {
  christmas: {
    backgroundColor: '#B9242B',
    backgroundImage: snow([0.55, 0.45, 0.4]),
    backgroundSize: '90px 90px, 58px 58px, 134px 134px',
    backgroundPosition: '0 0, 30px 40px, 70px 20px',
  },
  'sheep-2027': {
    backgroundColor: '#8E1719',
    backgroundImage: `${WAVE}, ${WAVE}`,
    backgroundSize: '88px 44px, 88px 44px',
    backgroundPosition: '0 0, 44px 22px',
  },
};

/** 엽서와 봉투 화면의 배경. 캘린더보다 한 단계 어둡다 */
export const CARD_BG: Record<Theme, CSSProperties> = {
  christmas: {
    backgroundColor: '#9E1C22',
    backgroundImage: snow([0.4, 0.3, 0]),
    backgroundSize: '90px 90px, 58px 58px',
    backgroundPosition: '0 0, 30px 40px',
  },
  'sheep-2027': { ...CALENDAR_BG['sheep-2027'], backgroundColor: '#7A1315' },
};

/** 받는 사람 화면의 글자 */
export const VIEW = {
  christmas: { font: FONT.batang, cardFont: FONT.dodum, color: '#FFF8EA', cardColor: '#FBF3E1', accent: '#FFE9C7', dim: 'rgba(46,4,8,.72)', dimDesk: 'rgba(46,4,8,.78)' },
  'sheep-2027': { font: FONT.serif, cardFont: FONT.serif, color: '#F4EDE0', cardColor: '#F4EDE0', accent: '#E8C98A', dim: 'rgba(34,3,5,.76)', dimDesk: 'rgba(34,3,5,.8)' },
} as const satisfies Record<Theme, unknown>;

/** 만드는 사람 화면의 색. 테마를 고르기 전의 화면은 크리스마스 색을 쓴다 */
export const UI = {
  christmas: {
    paper: '#FBF3E1',
    ink: '#3A211C',
    accent: '#C8372D',
    sub: '#6B4A36',
    line: '#E0CDA6',
    field: '#FFFDF7',
    chip: '#F1E4C6',
    note: '#F6DDA3',
    slot: '#DCCBA8',
    heading: { fontFamily: FONT.bagel, fontWeight: 400, fontSize: 22, lineHeight: '28px' } as CSSProperties,
    strip: 'repeating-linear-gradient(135deg, #C8372D 0 12px, #FBF3E1 12px 20px, #2B3A67 20px 32px, #FBF3E1 32px 40px)',
    lp: ['repeating-radial-gradient(circle, #141212 0 2px, #272222 2px 3.5px)', '#2F6B4F'],
  },
  'sheep-2027': {
    paper: '#F4EDE0',
    ink: '#2A1A17',
    accent: '#B5201F',
    sub: '#5A423B',
    line: '#DCCFBB',
    field: '#FFFDF8',
    chip: '#E9DFCE',
    note: '#F0DDB0',
    slot: '#D9CCB8',
    heading: { fontFamily: FONT.serif, fontWeight: 900, fontSize: 21, lineHeight: '28px', letterSpacing: '-0.5px' } as CSSProperties,
    strip: 'linear-gradient(#B5201F 0 5px, #C9A45A 5px 8px)',
    lp: ['repeating-radial-gradient(circle, #E9DFCE 0 2px, #D8CCB8 2px 3.5px)', '#B5201F'],
  },
} as const satisfies Record<Theme, unknown>;

export type Ui = (typeof UI)[Theme];

export const THEME_LABEL: Record<Theme, string> = { christmas: '크리스마스', 'sheep-2027': '붉은 양' };

export const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** 빈 칸을 회색으로 보이게 하는 필터. 편집 캘린더에서 쓴다 */
export const GRAY = 'grayscale(1) contrast(.5) brightness(1.12)';
