// 실제 DB와 사진 저장소에 붙어서 도는 시험. .env.local에 값이 없으면 건너뛴다.
// 만든 것은 시험이 끝날 때 지운다.
import { afterAll, describe, expect, it } from 'vitest';
import type { CardInput, EditData, ViewData } from '@/types/mail';
import { db } from './db';
import { hashEditId } from './ids';
import {
  cleanup,
  createCalendar,
  createPhotoUploads,
  createSingle,
  deleteMail,
  loadEdit,
  loadView,
  saveCard,
  saveGift,
} from './mails';
import { deleteObjects, publicUrl, smallKeyOf, statObject } from './storage';

const ready = Boolean(process.env.DATABASE_URL && process.env.S3_ENDPOINT);
const created: string[] = [];
const uploaded: string[] = [];

afterAll(async () => {
  for (const editId of created) await deleteMail(editId);
  // 올리기만 하고 엽서에 저장하지 않은 시험 파일도 지운다
  if (uploaded.length > 0) await deleteObjects(uploaded);
});

const song = {
  trackId: 1219218446,
  title: 'Through the Night',
  artist: 'IU',
  previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/x/mzaf_1.plus.aac.p.m4a',
  storeUrl: 'https://music.apple.com/us/album/through-the-night/1219218445?i=1219218446&uo=4',
};

/** 올리기 주소를 받아 실제로 올린다 */
async function upload(editId: string | null, bytes = 2000, small = 0): Promise<{ key: string; width: number; height: number }> {
  const uploads = await createPhotoUploads(editId, 1);
  if (!uploads.ok) throw new Error(uploads.error);
  const { key, url, smallUrl, headers } = uploads.value[0];
  const res = await fetch(url, { method: 'PUT', headers, body: new Uint8Array(bytes).fill(7) });
  if (!res.ok) throw new Error(`올리기 실패 ${res.status}`);
  uploaded.push(key);
  if (small) {
    const res2 = await fetch(smallUrl, { method: 'PUT', headers, body: new Uint8Array(small).fill(7) });
    if (!res2.ok) throw new Error(`작은 사진 올리기 실패 ${res2.status}`);
    uploaded.push(smallKeyOf(key));
  }
  return { key, width: 800, height: 600 };
}

function card(photos: CardInput['photos'], extra: Partial<CardInput> = {}): CardInput {
  return { title: '첫눈 오는 날', letter: '잘 지내지? https://example.com', photos, song, cardDate: null, ...extra };
}

const at = (iso: string) => new Date(iso);
const calendar = { theme: 'christmas', timezone: 'Asia/Seoul', startDate: '2026-12-14', endDate: '2026-12-25' };

describe.skipIf(!ready)('캘린더', () => {
  let editId = '';
  let viewId = '';

  it('만들면 링크 두 개가 나오고 칸은 모두 비어 있다', async () => {
    const made = await createCalendar(calendar, at('2026-12-10T00:00:00+09:00'));
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    ({ editId, viewId } = made.value);
    created.push(editId);
    expect(viewId).toHaveLength(22);
    expect(editId).toHaveLength(32);

    const edit = (await loadEdit(editId, at('2026-12-10T00:00:00+09:00'))) as Extract<EditData, { kind: 'calendar' }>;
    expect(edit.kind).toBe('calendar');
    expect(edit.days).toHaveLength(12);
    expect(edit.days[0]).toEqual({ index: 1, date: '2026-12-14', card: null });
    expect(edit.days[11].date).toBe('2026-12-25');
    expect(edit.keepUntil).toBe('2027-12-25');
    expect(edit.gift).toBe(null);
  });

  it('수정용 링크의 id는 DB에 그대로 남지 않는다', async () => {
    const rows = await db()`select edit_key_hash from mails where view_id = ${viewId}`;
    expect(rows[0].edit_key_hash).toBe(hashEditId(editId));
    expect(rows[0].edit_key_hash).not.toContain(editId);
  });

  it('틀린 링크로는 읽거나 쓸 수 없다', async () => {
    expect(await loadEdit(viewId)).toBe(null);
    expect(await loadView(editId)).toBe(null);
    expect(await loadEdit('x'.repeat(32))).toBe(null);
    expect((await saveCard('x'.repeat(32), 1, card([]))).ok).toBe(false);
    expect((await createPhotoUploads('x'.repeat(32), 1)).ok).toBe(false);
  });

  it('칸을 채우면 그 날짜부터 열린다', async () => {
    const photo = await upload(editId);
    expect((await saveCard(editId, 1, card([photo]))).ok).toBe(true);
    // 3번 칸(12월 16일)도 미리 채워 둔다
    const later = await upload(editId);
    expect((await saveCard(editId, 3, card([later], { title: '아직 비밀' }))).ok).toBe(true);

    // 12월 13일: 모두 잠김
    const before = (await loadView(viewId, at('2026-12-13T23:59:00+09:00'))) as Extract<ViewData, { kind: 'calendar' }>;
    expect(before.days.every((d) => d.state === 'locked' && d.card === null)).toBe(true);
    expect(JSON.stringify(before)).not.toContain('첫눈');

    // 12월 15일: 1번 열림, 2번 준비 중, 3번 잠김
    const mid = (await loadView(viewId, at('2026-12-15T00:00:00+09:00'))) as Extract<ViewData, { kind: 'calendar' }>;
    expect(mid.today).toBe('2026-12-15');
    expect(mid.days.map((d) => d.state).slice(0, 4)).toEqual(['open', 'preparing', 'locked', 'locked']);
    expect(mid.days[0].card?.title).toBe('첫눈 오는 날');
    expect(mid.days[0].card?.photos[0].url).toBe(publicUrl(photo.key));
    expect(mid.days[0].card?.song.title).toBe('Through the Night');
    // 잠긴 칸의 내용과 사진 주소는 내려가지 않는다
    const text = JSON.stringify(mid);
    expect(text).not.toContain('아직 비밀');
    expect(text).not.toContain(later.key);
    expect(text).not.toContain(editId);
    expect(text).not.toContain(hashEditId(editId));
  });

  it('기준 시간대의 날짜로 잠금을 푼다', async () => {
    // 한국 시간으로는 12월 14일 0시 5분, UTC로는 아직 13일
    const view = (await loadView(viewId, at('2026-12-13T15:05:00Z'))) as Extract<ViewData, { kind: 'calendar' }>;
    expect(view.days[0].state).toBe('open');
  });

  it('수정용 링크로는 잠긴 칸도 모두 보인다', async () => {
    const edit = (await loadEdit(editId, at('2026-12-13T00:00:00+09:00'))) as Extract<EditData, { kind: 'calendar' }>;
    expect(edit.days[2].card?.title).toBe('아직 비밀');
    expect(edit.days.filter((d) => d.card).length).toBe(2);
  });

  it('사진을 바꾸면 예전 파일을 저장소에서 지운다', async () => {
    const edit = (await loadEdit(editId)) as Extract<EditData, { kind: 'calendar' }>;
    const old = edit.days[0].card!.photos[0];
    const a = await upload(editId);
    const b = await upload(editId);
    expect((await saveCard(editId, 1, card([b, a]))).ok).toBe(true);
    expect(await statObject(old.key)).toBe(null);
    const after = (await loadEdit(editId)) as Extract<EditData, { kind: 'calendar' }>;
    expect(after.days[0].card!.photos.map((p) => p.key)).toEqual([b.key, a.key]);
    // 있던 사진을 그대로 두고 순서만 바꿔도 된다
    expect((await saveCard(editId, 1, card([a, b]))).ok).toBe(true);
    expect(await statObject(a.key)).not.toBe(null);
  });

  it('없는 칸, 올리지 않은 사진, 다른 엽서의 사진은 받지 않는다', async () => {
    const photo = await upload(editId);
    expect((await saveCard(editId, 13, card([photo]))).ok).toBe(false);
    expect((await saveCard(editId, 0, card([photo]))).ok).toBe(false);
    const ghost = { key: 'A'.repeat(22) + '.jpg', width: 1, height: 1 };
    expect((await saveCard(editId, 2, card([ghost]))).ok).toBe(false);
    // 1번 칸이 쓰고 있는 사진을 2번 칸에 넣으려는 경우
    const edit = (await loadEdit(editId)) as Extract<EditData, { kind: 'calendar' }>;
    const used = edit.days[0].card!.photos[0];
    expect((await saveCard(editId, 2, card([{ key: used.key, width: 1, height: 1 }]))).ok).toBe(false);
    expect(edit.days[1].card).toBe(null);
  });

  it('5MB를 넘는 사진은 지우고 거절한다', async () => {
    const big = await upload(editId, 5 * 1024 * 1024 + 1);
    expect((await saveCard(editId, 2, card([big]))).ok).toBe(false);
    expect(await statObject(big.key)).toBe(null);
  });

  it('작은 사진이 있으면 화면에 그것을 쓰고, 큰 사진과 같이 지운다', async () => {
    const photo = await upload(editId, 2000, 900);
    expect((await saveCard(editId, 9, card([photo]))).ok).toBe(true);
    const edit = (await loadEdit(editId)) as Extract<EditData, { kind: 'calendar' }>;
    const saved = edit.days[8].card!.photos[0];
    expect(saved.url).toBe(publicUrl(smallKeyOf(photo.key)));
    expect(saved.fullUrl).toBe(publicUrl(photo.key));

    // 작은 사진 없이 올린 것은 큰 사진을 그대로 쓴다
    const plain = await upload(editId);
    expect((await saveCard(editId, 9, card([plain]))).ok).toBe(true);
    const after = (await loadEdit(editId)) as Extract<EditData, { kind: 'calendar' }>;
    expect(after.days[8].card!.photos[0].url).toBe(publicUrl(plain.key));
    expect(after.days[8].card!.photos[0].fullUrl).toBe(publicUrl(plain.key));
    // 빠진 사진은 두 파일 모두 지워진다
    expect(await statObject(photo.key)).toBe(null);
    expect(await statObject(smallKeyOf(photo.key))).toBe(null);
  });

  it('올리기 주소는 정해진 형식으로만 쓸 수 있다', async () => {
    const uploads = await createPhotoUploads(editId, 1);
    if (!uploads.ok) throw new Error(uploads.error);
    const { key, url } = uploads.value[0];
    const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'text/html' }, body: '<script></script>' });
    expect(res.ok).toBe(false);
    expect(await statObject(key)).toBe(null);
  });

  it('마지막 선물은 종료일부터 열리고, 비우면 사라진다', async () => {
    const viewAt = async (iso: string) =>
      ((await loadView(viewId, at(iso))) as Extract<ViewData, { kind: 'calendar' }>).gift;
    expect((await viewAt('2026-12-25T00:00:00+09:00')).state).toBe('none');

    expect((await saveGift(editId, { letter: '선물이야', photos: [] })).ok).toBe(true);
    expect(await viewAt('2026-12-24T23:59:00+09:00')).toEqual({ state: 'locked' });
    expect(await viewAt('2026-12-25T00:00:00+09:00')).toEqual({ state: 'open', content: { letter: '선물이야', photos: [] } });

    const photo = await upload(editId);
    expect((await saveGift(editId, { letter: '', photos: [photo] })).ok).toBe(true);
    const open = await viewAt('2027-01-03T00:00:00+09:00');
    expect(open.state === 'open' && open.content.photos[0].key).toBe(photo.key);

    expect((await saveGift(editId, { letter: '', photos: [] })).ok).toBe(true);
    expect((await viewAt('2027-01-03T00:00:00+09:00')).state).toBe('none');
    expect(await statObject(photo.key)).toBe(null);
  });

  it('이미 끝난 기간이나 31일을 넘는 기간으로는 만들 수 없다', async () => {
    expect((await createCalendar(calendar, at('2026-12-26T00:00:00+09:00'))).ok).toBe(false);
    expect((await createCalendar({ ...calendar, endDate: '2027-01-14' }, at('2026-12-10T00:00:00+09:00'))).ok).toBe(false);
    expect((await createCalendar({ ...calendar, timezone: 'Nowhere' })).ok).toBe(false);
  });
});

describe.skipIf(!ready)('엽서 한 장', () => {
  it('써서 저장해야 만들어지고, 지우면 사진까지 없어진다', async () => {
    expect((await createSingle('christmas', card([]))).ok).toBe(false);

    const photo = await upload(null);
    const input = card([photo], { cardDate: '2027-01-01', letter: '가'.repeat(1000) });
    const made = await createSingle('sheep-2027', input);
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    const { editId, viewId } = made.value;
    created.push(editId);

    const view = (await loadView(viewId)) as Extract<ViewData, { kind: 'single' }>;
    expect(view.kind).toBe('single');
    expect(view.theme).toBe('sheep-2027');
    expect(view.card.cardDate).toBe('2027-01-01');
    expect(view.card.photos[0].url).toBe(publicUrl(photo.key));
    expect(JSON.stringify(view)).not.toContain(editId);
    // 사진은 인증 없이 열리고, 오래 저장해도 된다는 머리말이 붙는다
    const res = await fetch(view.card.photos[0].url);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/jpeg');
    expect(res.headers.get('cache-control')).toContain('immutable');

    const edit = (await loadEdit(editId)) as Extract<EditData, { kind: 'single' }>;
    expect(edit.card.title).toBe('첫눈 오는 날');
    expect(edit.keepUntil).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    expect((await saveCard(editId, 1, { ...input, title: '고친 제목' })).ok).toBe(true);
    expect(((await loadView(viewId)) as Extract<ViewData, { kind: 'single' }>).card.title).toBe('고친 제목');
    expect((await saveCard(editId, 2, input)).ok).toBe(false);
    expect((await saveGift(editId, { letter: 'x', photos: [] })).ok).toBe(false);

    expect((await deleteMail(editId)).ok).toBe(true);
    expect(await loadView(viewId)).toBe(null);
    expect(await loadEdit(editId)).toBe(null);
    expect(await statObject(photo.key)).toBe(null);
    expect((await deleteMail(editId)).ok).toBe(false);
  });
});

describe.skipIf(!ready)('정리 작업', () => {
  it('기한이 지난 것과 오래 비어 있던 캘린더만 지운다', async () => {
    const sql = db();
    // 기한이 지난 엽서, 종료일에서 40일이 지난 빈 캘린더, 종료일에서 10일이 지난 빈 캘린더
    await sql`insert into mails (view_id, edit_key_hash, kind, theme, expires_at)
              values ('test-expired-0000000000', 'test-hash-expired', 'single', 'christmas', now() - interval '1 minute')`;
    await sql`insert into mails (view_id, edit_key_hash, kind, theme, start_date, end_date, timezone, expires_at)
              values ('test-empty-old-00000000', 'test-hash-empty-old', 'calendar', 'christmas',
                      current_date - 50, current_date - 40, 'Asia/Seoul', now() + interval '300 days')`;
    await sql`insert into mails (view_id, edit_key_hash, kind, theme, start_date, end_date, timezone, expires_at)
              values ('test-empty-new-00000000', 'test-hash-empty-new', 'calendar', 'christmas',
                      current_date - 20, current_date - 10, 'Asia/Seoul', now() + interval '300 days')`;
    // 방금 올리고 저장하지 않은 사진은 하루가 지나기 전에는 지우지 않는다
    const fresh = await upload(null);

    try {
      const result = await cleanup();
      expect(result.mails).toBeGreaterThanOrEqual(2);
      const left = await sql`select view_id from mails where view_id like 'test-%'`;
      expect(left.map((r) => r.view_id)).toEqual(['test-empty-new-00000000']);
      expect(await statObject(fresh.key)).not.toBe(null);
      // 기한이 지난 것은 정리 작업이 돌기 전에도 열리지 않는다
      expect(await loadView('test-expired-0000000000')).toBe(null);
    } finally {
      await sql`delete from mails where view_id like 'test-%'`;
    }
  });
});
