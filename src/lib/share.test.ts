import { describe, expect, it } from 'vitest';
import type { CardContent, ViewData } from '@/types/mail';
import { shareOf } from './share';

const card = (title: string): CardContent => ({ title, letter: '', photos: [], song: { trackId: 1, title: 't', artist: 'a', previewUrl: 'https://example.com/p.m4a', storeUrl: null }, cardDate: null });
const calendar = (theme: ViewData['theme'], startDate: string, endDate: string, count: number): ViewData => ({
  kind: 'calendar',
  theme,
  startDate,
  endDate,
  today: startDate,
  days: Array.from({ length: count }, (_, i) => ({ index: i + 1, date: startDate, state: 'locked' as const, card: null })),
  gift: { state: 'none' },
});

describe('공유 미리보기', () => {
  it('엽서 한 장은 엽서 제목을 보여 준다', () => {
    expect(shareOf({ kind: 'single', theme: 'christmas', card: card('메리 크리스마스') })).toEqual({ title: '메리 크리스마스', description: '엽서가 도착했어요.', image: '/og/christmas-single.jpg' });
    expect(shareOf({ kind: 'single', theme: 'sheep-2027', card: card('새해 복 많이 받아요') })).toEqual({ title: '새해 복 많이 받아요', description: '연하장이 도착했어요.', image: '/og/sheep-2027-single.jpg' });
  });

  it('제목이 비어 있으면 도착했다는 말을 제목으로 쓴다', () => {
    expect(shareOf({ kind: 'single', theme: 'christmas', card: card('  ') }).title).toBe('엽서가 도착했어요');
  });

  it('캘린더는 내용을 감추고 몇 장이 언제 열리는지만 알린다', () => {
    expect(shareOf(calendar('christmas', '2026-12-01', '2026-12-25', 25))).toEqual({ title: '엽서 25장이 도착했어요', description: '12월 1일부터 25일까지 하루에 한 장씩 열려요.', image: '/og/christmas-calendar.jpg' });
    expect(shareOf(calendar('sheep-2027', '2026-12-26', '2027-01-01', 7))).toMatchObject({ title: '연하장 7장이 도착했어요', description: '12월 26일부터 1월 1일까지 하루에 한 장씩 열려요.' });
  });

  it('없는 링크는 사이트 기본 미리보기를 쓴다', () => {
    expect(shareOf(null).image).toBe('/og/home.jpg');
  });
});
