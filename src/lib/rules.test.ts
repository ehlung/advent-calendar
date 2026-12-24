import { describe, expect, it } from 'vitest';
import { dayState, giftState, validateCalendar, validateCard, validateGift } from './rules';

const song = {
  trackId: 1219218446,
  title: 'Through the Night',
  artist: 'IU',
  previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/x/mzaf_1.plus.aac.p.m4a',
  storeUrl: 'https://music.apple.com/us/album/through-the-night/1219218445?i=1219218446&uo=4',
};
const photo = { key: 'AAAAAAAAAAAAAAAAAAAAAA.jpg', width: 2048, height: 1536 };
const card = { title: '첫눈 오는 날', letter: '잘 지내지?', photos: [photo], song, cardDate: null };

describe('dayState', () => {
  it('오늘이거나 지난 칸은 내용이 있으면 열리고 없으면 준비 중이다', () => {
    expect(dayState('2026-12-24', '2026-12-25', true)).toBe('open');
    expect(dayState('2026-12-25', '2026-12-25', true)).toBe('open');
    expect(dayState('2026-12-25', '2026-12-25', false)).toBe('preparing');
  });

  it('아직 오지 않은 칸은 내용이 있어도 잠겨 있다', () => {
    expect(dayState('2026-12-26', '2026-12-25', true)).toBe('locked');
    expect(dayState('2026-12-26', '2026-12-25', false)).toBe('locked');
  });
});

describe('giftState', () => {
  it('넣지 않았으면 없고, 종료일부터 열린다', () => {
    expect(giftState('2026-12-25', '2026-12-25', false)).toBe('none');
    expect(giftState('2026-12-25', '2026-12-24', true)).toBe('locked');
    expect(giftState('2026-12-25', '2026-12-25', true)).toBe('open');
    expect(giftState('2026-12-25', '2027-01-03', true)).toBe('open');
  });
});

describe('validateCalendar', () => {
  const base = { theme: 'christmas', timezone: 'Asia/Seoul', startDate: '2026-12-14', endDate: '2026-12-25' };
  const today = '2026-12-10';

  it('31일까지 받는다', () => {
    expect(validateCalendar(base, today).ok).toBe(true);
    expect(validateCalendar({ ...base, startDate: '2026-12-01', endDate: '2026-12-31' }, today).ok).toBe(true);
    expect(validateCalendar({ ...base, startDate: '2026-12-01', endDate: '2027-01-01' }, today).ok).toBe(false);
  });

  it('순서가 뒤집혔거나 이미 끝난 기간은 받지 않는다', () => {
    expect(validateCalendar({ ...base, startDate: '2026-12-26' }, today).ok).toBe(false);
    expect(validateCalendar(base, '2026-12-26').ok).toBe(false);
    expect(validateCalendar(base, '2026-12-25').ok).toBe(true);
  });

  it('테마와 시간대를 확인한다', () => {
    expect(validateCalendar({ ...base, theme: 'halloween' }, today).ok).toBe(false);
    expect(validateCalendar({ ...base, timezone: 'Mars/Phobos' }, today).ok).toBe(false);
    expect(validateCalendar(null, today).ok).toBe(false);
  });
});

describe('validateCard', () => {
  it('제목, 편지, 사진, 노래가 모두 있어야 한다', () => {
    expect(validateCard(card, false).ok).toBe(true);
    expect(validateCard({ ...card, title: '  ' }, false).ok).toBe(false);
    expect(validateCard({ ...card, letter: '' }, false).ok).toBe(false);
    expect(validateCard({ ...card, photos: [] }, false).ok).toBe(false);
    expect(validateCard({ ...card, song: null }, false).ok).toBe(false);
  });

  it('제목은 12자, 편지는 하루 칸 500자와 일회성 엽서 1000자까지다', () => {
    expect(validateCard({ ...card, title: '가'.repeat(12) }, false).ok).toBe(true);
    expect(validateCard({ ...card, title: '가'.repeat(13) }, false).ok).toBe(false);
    expect(validateCard({ ...card, letter: '가'.repeat(500) }, false).ok).toBe(true);
    expect(validateCard({ ...card, letter: '가'.repeat(501) }, false).ok).toBe(false);
    const single = { ...card, cardDate: '2027-01-01' };
    expect(validateCard({ ...single, letter: '가'.repeat(1000) }, true).ok).toBe(true);
    expect(validateCard({ ...single, letter: '가'.repeat(1001) }, true).ok).toBe(false);
  });

  it('이모지는 1자로 세지만 바이트 상한은 넘지 못한다', () => {
    expect(validateCard({ ...card, title: '👨‍👩‍👧‍👦'.repeat(12) }, false).ok).toBe(true);
    // 글자 하나에 꾸밈 조각을 계속 붙인 것
    expect(validateCard({ ...card, title: 'a' + '\u0301'.repeat(2000) }, false).ok).toBe(false);
  });

  it('사진은 3장까지이고 저장소 파일 이름 꼴이어야 한다', () => {
    const p = (n: number) => ({ ...photo, key: `${String(n).repeat(22)}.jpg` });
    expect(validateCard({ ...card, photos: [p(1), p(2), p(3)] }, false).ok).toBe(true);
    expect(validateCard({ ...card, photos: [p(1), p(2), p(3), p(4)] }, false).ok).toBe(false);
    expect(validateCard({ ...card, photos: [p(1), p(1)] }, false).ok).toBe(false);
    expect(validateCard({ ...card, photos: [{ ...photo, key: '../etc/passwd' }] }, false).ok).toBe(false);
    expect(validateCard({ ...card, photos: [{ ...photo, width: 0 }] }, false).ok).toBe(false);
  });

  it('미리듣기 주소는 Apple의 서버만 받는다', () => {
    const bad = { ...song, previewUrl: 'https://example.com/a.m4a' };
    expect(validateCard({ ...card, song: bad }, false).ok).toBe(false);
    expect(validateCard({ ...card, song: { ...song, previewUrl: 'http://audio-ssl.itunes.apple.com/a' } }, false).ok).toBe(false);
    expect(validateCard({ ...card, song: { ...song, storeUrl: 'https://evil.example/music.apple.com' } }, false).ok).toBe(false);
    expect(validateCard({ ...card, song: { ...song, storeUrl: null } }, false).ok).toBe(true);
  });

  it('일회성 엽서는 엽서에 적을 날짜가 있어야 한다', () => {
    expect(validateCard(card, true).ok).toBe(false);
    expect(validateCard({ ...card, cardDate: '2027-01-01' }, true).ok).toBe(true);
    const day = validateCard({ ...card, cardDate: '2027-01-01' }, false);
    expect(day.ok && day.value.cardDate).toBe(null);
  });

  it('앞뒤 공백을 다듬는다', () => {
    const r = validateCard({ ...card, title: '  제목\n줄  ', letter: '\r\n편지\r\n둘째 줄\n\n' }, false);
    expect(r.ok && r.value.title).toBe('제목 줄');
    expect(r.ok && r.value.letter).toBe('편지\n둘째 줄');
  });
});

describe('validateGift', () => {
  it('사진이나 편지 하나만 있어도 되고, 둘 다 비어도 형식은 맞다', () => {
    expect(validateGift({ letter: '선물이야', photos: [] }).ok).toBe(true);
    expect(validateGift({ letter: '', photos: [photo] }).ok).toBe(true);
    expect(validateGift({ letter: '', photos: [] }).ok).toBe(true);
    expect(validateGift({ letter: '가'.repeat(1001), photos: [] }).ok).toBe(false);
  });
});
