// 첫 화면의 그림: 우표 몇 장과 빨간 봉투. 화면 너비에 따라 세 가지 배치 가운데 하나만 보인다(globals.css).
import type { Tile } from '@/lib/layout';
import { XmasStamp } from '@/themes/christmas/Stamp';

const tile = (r: number, c: number, w: number, h: number, uw: number, uh: number): Tile => ({ r, c, w, h, t: 's', wpx: w * uw + (w - 1) * 10, hpx: h * uh + (h - 1) * 10 });

/** [줄, 열, 가로 칸, 세로 칸, 우표 종류, 날짜] */
type Spec = [number, number, number, number, number, number];

const ARTS: { name: string; cols: number; uw: number; uh: number; width: number; stamps: Spec[]; envelope: [number, number, number] }[] = [
  { name: 'art-phone', cols: 4, uw: 70, uh: 150, width: 310, stamps: [[0, 0, 2, 2, 0, 14], [0, 2, 1, 1, 2, 15], [0, 3, 1, 1, 5, 16]], envelope: [2, 3, 146] },
  {
    name: 'art-tablet',
    cols: 6,
    uw: 100,
    uh: 200,
    width: 650,
    stamps: [[0, 0, 2, 2, 0, 14], [0, 2, 1, 1, 2, 15], [0, 3, 1, 1, 5, 16], [0, 4, 2, 1, 9, 17], [1, 4, 1, 1, 3, 18], [1, 5, 1, 1, 7, 19], [2, 0, 2, 1, 1, 20], [2, 2, 1, 1, 4, 21], [2, 3, 1, 1, 10, 22], [2, 4, 2, 1, 6, 23]],
    envelope: [2, 3, 190],
  },
  {
    name: 'art-desktop',
    cols: 5,
    uw: 100,
    uh: 190,
    width: 540,
    stamps: [[0, 0, 2, 2, 0, 14], [0, 2, 1, 1, 2, 15], [0, 3, 1, 1, 5, 16], [0, 4, 1, 1, 3, 17], [1, 4, 1, 1, 7, 18], [2, 0, 2, 1, 1, 19], [2, 2, 1, 1, 4, 20], [2, 3, 2, 1, 9, 21]],
    envelope: [2, 3, 190],
  },
];

export function RedEnvelope({ width, rotate = -4 }: { width: number; rotate?: number }) {
  return (
    <svg viewBox="0 0 124 80" width={width} height={Math.round((width * 80) / 124)} style={{ transform: `rotate(${rotate}deg)` }}>
      <rect width="124" height="80" rx="4" fill="#C8372D" />
      <rect x="3.5" y="3.5" width="117" height="73" rx="2" fill="none" stroke="#FBF3E1" strokeWidth="3" strokeDasharray="7 5" />
      <path d="M6 6L62 46L118 6" fill="none" stroke="#8E1F1F" strokeWidth="1.5" />
      <rect x="90" y="12" width="20" height="24" fill="#FBF3E1" />
      <rect x="93" y="15" width="14" height="18" fill="#2F6B4F" />
    </svg>
  );
}

export function HomeArt() {
  return (
    <>
      {ARTS.map((a) => (
        <div key={a.name} className={a.name} style={{ width: a.width, flexShrink: 0, display: 'grid', gridTemplateColumns: `repeat(${a.cols}, minmax(0, 1fr))`, gridAutoRows: a.uh, gap: 10 }}>
          {a.stamps.map(([r, c, w, h, skin, day]) => (
            <XmasStamp key={day} tile={tile(r, c, w, h, a.uw, a.uh)} index={skin} day={day} mon="DEC" />
          ))}
          <div style={{ gridArea: `${a.envelope[0]} / ${a.envelope[1]} / span 1 / span 2`, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: 'drop-shadow(0 2px 3px rgba(40,0,0,.45))' }}>
            <RedEnvelope width={a.envelope[2]} />
          </div>
        </div>
      ))}
    </>
  );
}
