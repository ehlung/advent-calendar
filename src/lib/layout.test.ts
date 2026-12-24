import { describe, expect, it } from 'vitest';
import { deviceOf, geometry, gridFor, tiling } from './layout';

describe('gridFor', () => {
  it('폰은 일수로 격자를 정한다 (docs/03-디자인.md의 표)', () => {
    const grid = (n: number) => gridFor(n, false, 350, 524);
    expect(grid(3)).toEqual({ C: 2, R: 3 });
    expect(grid(7)).toEqual({ C: 3, R: 4 });
    expect(grid(12)).toEqual({ C: 4, R: 5 });
    expect(grid(25)).toEqual({ C: 4, R: 8 });
    expect(grid(31)).toEqual({ C: 4, R: 10 });
  });

  it('아이패드 12일은 시안과 같은 5x5다', () => {
    expect(gridFor(12, 'tablet', 740, 860)).toEqual({ C: 5, R: 5 });
  });
});

describe('tiling', () => {
  it('1일부터 31일까지 어느 기기에서도 빈자리와 겹침 없이 채운다', () => {
    const screens = [
      { wide: false as const, W: 350, avail: 524 },
      { wide: 'tablet' as const, W: 740, avail: 860 },
      { wide: true as const, W: 1190, avail: 598 },
    ];
    for (const s of screens) {
      for (let n = 1; n <= 31; n++) {
        const g = geometry(n, s.W, s.avail, s.wide);
        expect(g.tiles).toHaveLength(n);
        const seen = new Set<string>();
        for (const t of g.tiles) {
          for (let y = t.r; y < t.r + t.h; y++) {
            for (let x = t.c; x < t.c + t.w; x++) {
              expect(x).toBeLessThan(g.C);
              expect(y).toBeLessThan(g.R);
              expect(seen.has(`${y},${x}`)).toBe(false);
              seen.add(`${y},${x}`);
            }
          }
        }
        expect(seen.size).toBe(g.C * g.R);
      }
    }
  });

  it('놓을 수 없는 격자는 null이다', () => {
    expect(tiling(5, 2, 2)).toBeNull();
  });
});

describe('geometry', () => {
  it('한 화면에 들어오면 격자 높이를 남는 높이에 정확히 맞춘다', () => {
    const g = geometry(12, 350, 524, false);
    expect(g.gridH).toBeCloseTo(524, 6);
    expect(g.p).toBeGreaterThan(8);
    expect(g.p).toBeLessThan(12);
  });

  it('줄이 너무 낮아지면 한 줄을 90px로 두고 화면을 넘긴다', () => {
    const g = geometry(31, 350, 524, false);
    expect(g.uh).toBe(90);
    expect(g.gridH).toBe(10 * 90 + 9 * 10);
  });
});

describe('deviceOf', () => {
  it('너비로 기기를 나눈다', () => {
    expect(deviceOf(390)).toBe('phone');
    expect(deviceOf(820)).toBe('tablet');
    expect(deviceOf(1280)).toBe('desktop');
  });
});
