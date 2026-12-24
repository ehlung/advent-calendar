import { describe, expect, it } from 'vitest';
import { cardMeta } from './cardMeta';

describe('cardMeta', () => {
  it('캘린더의 칸은 캘린더에 그린 우표와 같은 번호를 쓴다', () => {
    // 캘린더는 칸 순서를 0부터 세어 우표를 고른다. 네 번째 칸은 3번 우표다.
    expect(cardMeta('christmas', '2026-12-23', 4, 12)).toMatchObject({ headLeft: 'TRACK 4 / 12', headRight: '2026.12.23', postmark: { mon: 'DEC', day: 23 }, stamp: 3 });
    expect(cardMeta('christmas', '2026-12-20', 1, 12).stamp).toBe(0);
  });

  it('일회성 엽서는 봉투와 같은 초록 우표를 쓴다', () => {
    expect(cardMeta('christmas', '2026-12-25')).toMatchObject({ headLeft: 'POSTCARD', stamp: 2 });
  });
});
