// 캘린더 칸 배치. 화면을 격자로 나누고, 칸 하나가 1x1(작은 칸), 2x1(넓은 칸), 2x2(큰 칸) 가운데 하나를 차지한다.
// 격자 칸 수가 일수보다 많은 만큼을 넓은 칸과 큰 칸이 메워서 빈자리 없이 꽉 찬다. 설명은 docs/03-디자인.md에 있다.

/** 칸 사이 간격이자 우표 톱니 간격(가로) */
export const GAP = 10;
/** 격자 한 줄의 최소 높이. 이보다 낮아지면 화면에 맞추지 않고 스크롤한다 */
export const MIN_UNIT_H = 90;
/** 컴퓨터에서 4일 이하일 때의 격자 크기. 칸이 화면을 다 덮지 않게 줄여서 가운데에 놓는다 */
export const SMALL_W = 720;
export const SMALL_H = 420;

/** 폰은 false, 아이패드는 'tablet', 컴퓨터는 true */
export type Wide = false | true | 'tablet';

export type TileKind = 'B' | 'W' | 's';

export type Cell = { r: number; c: number; w: number; h: number; t: TileKind };

/** 격자 위치와 픽셀 크기를 아는 칸 */
export type Tile = Cell & { wpx: number; hpx: number };

export type Geometry = {
  C: number;
  R: number;
  /** 격자 한 칸의 가로, 세로 */
  uw: number;
  uh: number;
  /** 세로 간격. 격자 높이를 맞추려고 10 근처에서 조정한 값이다 */
  p: number;
  gridH: number;
  tiles: Tile[];
  big: number;
  wide: number;
  single: number;
};

/**
 * 격자의 열 수와 줄 수를 고른다. 폰은 일수로 정한다.
 * 아이패드와 컴퓨터는 한 화면에 다 들어오는 격자 후보 가운데, 칸의 가로세로 비가 0.85에 가깝고
 * 남는 격자 칸(큰 칸과 넓은 칸이 메울 자리)이 적당한 것을 고른다.
 */
export function gridFor(n: number, wide: Wide, W: number, avail: number): { C: number; R: number } {
  if (wide) {
    const maxC = wide === 'tablet' ? 6 : 10;
    const want = n <= 4 ? 1 : n <= 12 ? 0.6 : n <= 20 ? 0.45 : 0.3;
    const minE = Math.ceil(n * (n <= 20 ? 0.35 : 0.25));
    let best: { C: number; R: number; score: number } | null = null;
    for (let C = 1; C <= maxC; C++) {
      for (let R = 1; R <= 10; R++) {
        const E = C * R - n;
        if (E < minE) continue;
        const big = E >= 3 && C >= 2 && R >= 2 ? Math.max(1, Math.floor(E / 4)) : 0;
        if (n - big - (E - 3 * big) < 0) continue;
        const uw = (W - (C - 1) * GAP) / C;
        const uh = (avail - (R - 1) * GAP) / R;
        if (uh < MIN_UNIT_H) continue;
        if (!tiling(n, C, R)) continue;
        const score = Math.abs(Math.log(uw / uh / 0.85)) + 0.35 * Math.abs(E / n - want);
        if (!best || score < best.score) best = { C, R, score };
      }
    }
    if (best) return { C: best.C, R: best.R };
  }
  const C = wide === 'tablet' ? 5 : wide ? 10 : n <= 4 ? 2 : n <= 9 ? 3 : 4;
  const f = n <= 12 ? 1.5 : n <= 20 ? 1.35 : 1.25;
  const uw = (W - (C - 1) * GAP) / C;
  // 줄 수는 일수로 정한 값과, 칸이 너무 길쭉해지지 않는 값 가운데 큰 쪽이다.
  const R = Math.max(1, Math.ceil((n * f) / C), wide === 'tablet' ? Math.round(avail / (uw * 1.2 + GAP)) : 0);
  return { C, R };
}

/** n개의 칸을 C x R 격자에 빈자리 없이 놓는다. 놓을 수 없으면 null이다 */
export function tiling(n: number, C: number, R: number): { tiles: Cell[]; big: number; wide: number; single: number } | null {
  const E = C * R - n;
  const big = E >= 3 && C >= 2 && R >= 2 ? Math.max(1, Math.floor(E / 4)) : 0;
  const wide = E - 3 * big;
  if (E < 0 || n - big - wide < 0) return null;
  // 큰 칸과 넓은 칸이 한쪽에 몰리지 않게, 순서상 고르게 떨어진 자리를 목표로 잡는다.
  // 목표 자리에 안 들어가면 그 뒤에서 처음 들어가는 자리에 놓는다.
  const target: Record<'B' | 'W', number[]> = { B: [], W: [] };
  for (let i = 0; i < big; i++) target.B.push(Math.floor(((i + 0.3) * n) / big));
  for (let i = 0; i < wide; i++) target.W.push(Math.floor(((i + 0.65) * n) / wide));
  const occ = Array.from({ length: R }, () => Array<boolean>(C).fill(false));
  const left: Record<TileKind, number> = { B: big, W: wide, s: n - big - wide };
  const dims: Record<TileKind, [number, number]> = { B: [2, 2], W: [2, 1], s: [1, 1] };
  const out: Cell[] = [];
  const first = (): [number, number] | null => {
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (!occ[r][c]) return [r, c];
    return null;
  };
  const fits = (r: number, c: number, w: number, h: number) => {
    if (c + w > C || r + h > R) return false;
    for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (occ[y][x]) return false;
    return true;
  };
  const mark = (r: number, c: number, w: number, h: number, v: boolean) => {
    for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) occ[y][x] = v;
  };
  const due = (t: 'B' | 'W', i: number) => left[t] > 0 && target[t][target[t].length - left[t]] <= i;
  const go = (i: number): boolean => {
    const p = first();
    if (i === n) return p === null;
    if (!p) return false;
    const [r, c] = p;
    const pref: TileKind[] = due('B', i) ? ['B', 'W', 's'] : due('W', i) ? ['W', 's', 'B'] : ['s', 'W', 'B'];
    for (const t of pref) {
      if (left[t] <= 0) continue;
      const [w, h] = dims[t];
      if (!fits(r, c, w, h)) continue;
      mark(r, c, w, h, true);
      left[t]--;
      out.push({ r, c, w, h, t });
      if (go(i + 1)) return true;
      out.pop();
      left[t]++;
      mark(r, c, w, h, false);
    }
    return false;
  };
  if (!go(0)) return null;
  return { tiles: out, big, wide, single: n - big - wide };
}

/**
 * 칸의 픽셀 크기까지 정한다. 격자 높이를 avail에 정확히 맞추려고 세로 간격을 10 근처에서 조정한다.
 * force에 { C, R }을 주면 격자를 새로 고르지 않는다.
 */
export function geometry(n: number, W: number, avail: number, wide: Wide, force?: { C: number; R: number }): Geometry {
  const { C, R } = force ?? gridFor(n, wide, W, avail);
  const uw = (W - (C - 1) * GAP) / C;
  let p = GAP;
  let k = MIN_UNIT_H / GAP;
  if ((avail - (R - 1) * GAP) / R >= MIN_UNIT_H) {
    k = Math.round((avail / GAP + 1) / R - 1);
    p = avail / (R * (k + 1) - 1);
  }
  const uh = k * p;
  const gridH = R * uh + (R - 1) * p;
  const t = tiling(n, C, R);
  if (!t) throw new Error(`칸을 놓을 수 없는 격자: ${n}칸, ${C}x${R}`);
  const tiles = t.tiles.map((x) => ({ ...x, wpx: x.w * uw + (x.w - 1) * GAP, hpx: x.h * uh + (x.h - 1) * p }));
  return { C, R, uw, uh, p, gridH, tiles, big: t.big, wide: t.wide, single: t.single };
}

export type Device = 'phone' | 'tablet' | 'desktop';

/** 화면 너비로 기기를 나눈다. 폰은 700px 미만, 컴퓨터는 1100px 이상이다 */
export function deviceOf(width: number): Device {
  return width < 700 ? 'phone' : width < 1100 ? 'tablet' : 'desktop';
}

export const wideOf = (device: Device): Wide => (device === 'desktop' ? true : device === 'tablet' ? 'tablet' : false);

/** 화면 좌우 여백 */
export const padOf = (device: Device): number => (device === 'desktop' ? 45 : device === 'tablet' ? 40 : 20);
