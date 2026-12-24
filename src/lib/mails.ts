// 캘린더와 엽서를 읽고 쓰는 곳. DB와 사진 저장소를 만지는 코드는 모두 여기를 거친다.
// 규칙은 docs/04-데이터구조.md의 "규칙"에 있다.
import 'server-only';
import type {
  CardContent,
  CreateCalendarInput,
  DateString,
  EditData,
  EditDay,
  GiftContent,
  MailKind,
  Photo,
  PhotoInput,
  Result,
  Theme,
  ViewData,
  ViewDay,
} from '@/types/mail';
import { dateOfDay, dayCount, todayIn } from './dates';
import { db } from './db';
import { hashEditId, isEditId, isViewId, newEditId, newStorageKey, newViewId } from './ids';
import { dayState, giftState, validateCalendar, validateCard, validateGift } from './rules';
import { PHOTO_CONTENT_TYPE, createUploadUrl, deleteObjects, listObjects, publicUrl, smallKeyOf, statObject } from './storage';
import { LIMITS } from './text';

/** 일회성 엽서는 시간대가 없어서, 보관 기한을 날짜로 적을 때 이 시간대를 쓴다 */
const DEFAULT_TIMEZONE = 'Asia/Seoul';

const NOT_FOUND = '찾을 수 없어요. 지워졌거나 주소가 잘못됐어요.';

type MailRow = {
  id: string;
  view_id: string;
  kind: MailKind;
  theme: Theme;
  start_date: DateString | null;
  end_date: DateString | null;
  timezone: string | null;
  created_at: string;
  keep_until: DateString;
};

type CardRow = {
  kind: 'day' | 'gift';
  day_index: number;
  title: string | null;
  letter: string | null;
  card_date: DateString | null;
  song_track_id: string | null;
  song_title: string | null;
  song_artist: string | null;
  song_preview_url: string | null;
  song_store_url: string | null;
  photos: { key: string; width: number; height: number; small: boolean }[];
};

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

// ---------------------------------------------------------------------------
// 읽기
// ---------------------------------------------------------------------------

async function findMailByEditId(editId: string): Promise<MailRow | null> {
  if (!isEditId(editId)) return null;
  const rows = await db()`
    select id::text, view_id, kind, theme, start_date::text, end_date::text, timezone, created_at::text,
           ((expires_at - interval '1 day') at time zone coalesce(timezone, ${DEFAULT_TIMEZONE}))::date::text as keep_until
    from mails
    where edit_key_hash = ${hashEditId(editId)} and expires_at > now()`;
  return (rows[0] as MailRow | undefined) ?? null;
}

async function findMailByViewId(viewId: string): Promise<MailRow | null> {
  if (!isViewId(viewId)) return null;
  const rows = await db()`
    select id::text, view_id, kind, theme, start_date::text, end_date::text, timezone, created_at::text,
           ((expires_at - interval '1 day') at time zone coalesce(timezone, ${DEFAULT_TIMEZONE}))::date::text as keep_until
    from mails
    where view_id = ${viewId} and expires_at > now()`;
  return (rows[0] as MailRow | undefined) ?? null;
}

async function loadCards(mailId: string): Promise<CardRow[]> {
  const rows = await db()`
    select c.kind, c.day_index::int, c.title, c.letter, c.card_date::text,
           c.song_track_id::text, c.song_title, c.song_artist, c.song_preview_url, c.song_store_url,
           coalesce(
             (select json_agg(json_build_object('key', p.storage_key, 'width', p.width, 'height', p.height, 'small', p.small_bytes is not null)
                              order by p.position)
              from photos p where p.card_id = c.id),
             '[]'::json
           ) as photos
    from cards c
    where c.mail_id = ${mailId}::bigint
    order by c.day_index`;
  return rows as CardRow[];
}

function toPhotos(row: CardRow): Photo[] {
  return row.photos.map((p) => ({ key: p.key, url: publicUrl(p.small ? smallKeyOf(p.key) : p.key), fullUrl: publicUrl(p.key), width: p.width, height: p.height }));
}

function toCard(row: CardRow): CardContent {
  return {
    title: row.title ?? '',
    letter: row.letter ?? '',
    photos: toPhotos(row),
    song: {
      trackId: Number(row.song_track_id),
      title: row.song_title ?? '',
      artist: row.song_artist ?? '',
      previewUrl: row.song_preview_url ?? '',
      storeUrl: row.song_store_url,
    },
    cardDate: row.card_date,
  };
}

function toGift(row: CardRow): GiftContent {
  return { letter: row.letter ?? '', photos: toPhotos(row) };
}

/** 수정용 링크로 들어왔을 때. 모든 칸의 내용을 보낸다 */
export async function loadEdit(editId: string, now: Date = new Date()): Promise<EditData | null> {
  const mail = await findMailByEditId(editId);
  if (!mail) return null;
  const cards = await loadCards(mail.id);
  const base = { viewId: mail.view_id, theme: mail.theme, keepUntil: mail.keep_until, createdAt: mail.created_at };

  if (mail.kind === 'single') {
    const row = cards.find((c) => c.kind === 'day');
    if (!row) return null;
    return { ...base, kind: 'single', card: toCard(row) };
  }

  const startDate = mail.start_date!;
  const endDate = mail.end_date!;
  const timezone = mail.timezone!;
  const byIndex = new Map(cards.filter((c) => c.kind === 'day').map((c) => [c.day_index, c]));
  const days: EditDay[] = Array.from({ length: dayCount(startDate, endDate) }, (_, i) => {
    const row = byIndex.get(i + 1);
    return { index: i + 1, date: dateOfDay(startDate, i + 1), card: row ? toCard(row) : null };
  });
  const giftRow = cards.find((c) => c.kind === 'gift');
  return {
    ...base,
    kind: 'calendar',
    startDate,
    endDate,
    timezone,
    today: todayIn(timezone, now),
    days,
    gift: giftRow ? toGift(giftRow) : null,
  };
}

/**
 * 전달 링크로 들어왔을 때. 열린 칸의 내용만 보낸다.
 * 잠긴 칸과 준비 중인 칸은 내용이 채워져 있어도 날짜와 상태만 보낸다.
 */
export async function loadView(viewId: string, now: Date = new Date()): Promise<ViewData | null> {
  const mail = await findMailByViewId(viewId);
  if (!mail) return null;
  const cards = await loadCards(mail.id);

  if (mail.kind === 'single') {
    const row = cards.find((c) => c.kind === 'day');
    if (!row) return null;
    return { kind: 'single', theme: mail.theme, card: toCard(row) };
  }

  const startDate = mail.start_date!;
  const endDate = mail.end_date!;
  const today = todayIn(mail.timezone!, now);
  const byIndex = new Map(cards.filter((c) => c.kind === 'day').map((c) => [c.day_index, c]));
  const days: ViewDay[] = Array.from({ length: dayCount(startDate, endDate) }, (_, i) => {
    const date = dateOfDay(startDate, i + 1);
    const row = byIndex.get(i + 1);
    const state = dayState(date, today, Boolean(row));
    return { index: i + 1, date, state, card: state === 'open' && row ? toCard(row) : null };
  });

  const giftRow = cards.find((c) => c.kind === 'gift');
  const state = giftState(endDate, today, Boolean(giftRow));
  const gift: Extract<ViewData, { kind: 'calendar' }>['gift'] =
    state === 'open' && giftRow ? { state: 'open', content: toGift(giftRow) } : { state: state === 'open' ? 'none' : state };

  return { kind: 'calendar', theme: mail.theme, startDate, endDate, today, days, gift };
}

// ---------------------------------------------------------------------------
// 사진
// ---------------------------------------------------------------------------

/**
 * 수정용 링크가 있어야 올리기 주소를 받을 수 있다.
 * 사진 한 장에 주소 두 개를 준다. url은 큰 사진(긴 변 2048px), smallUrl은 화면용 작은 사진(긴 변 1280px)을 올리는 곳이다.
 */
export async function createPhotoUploads(
  editId: string | null,
  count: number,
): Promise<Result<{ key: string; url: string; smallUrl: string; headers: Record<string, string> }[]>> {
  // 일회성 엽서는 처음 쓸 때 아직 수정용 링크가 없다. 그때만 editId 없이 받는다
  if (editId !== null && !(await findMailByEditId(editId))) return fail(NOT_FOUND);
  if (!Number.isInteger(count) || count < 1 || count > LIMITS.photos) return fail('사진은 3장까지 넣을 수 있어요.');
  const uploads = await Promise.all(
    Array.from({ length: count }, async () => {
      const key = newStorageKey();
      const [full, small] = await Promise.all([createUploadUrl(key), createUploadUrl(smallKeyOf(key))]);
      return { key, url: full.url, smallUrl: small.url, headers: full.headers };
    }),
  );
  return { ok: true, value: uploads };
}

/** 저장소에 있는 파일의 용량. small은 화면용 작은 사진이고, 없으면 null이다 */
type Sizes = { bytes: number; small: number | null };
type CheckedPhoto = PhotoInput & Sizes;

const acceptable = (stat: { bytes: number; contentType: string | null }) => stat.bytes >= 1 && stat.bytes <= LIMITS.photoBytes && stat.contentType === PHOTO_CONTENT_TYPE;

/** 사진 파일은 큰 것과 작은 것을 같이 지운다. 없는 파일은 그냥 넘어간다 */
const deletePhotoFiles = (keys: string[]) => deleteObjects(keys.flatMap((key) => [key, smallKeyOf(key)]));

/**
 * 새로 올라온 사진을 저장소에서 확인한다. 이미 이 엽서에 있던 사진은 그대로 쓴다.
 * 올리기 주소를 만들 때 크기를 막을 방법이 없어서 여기서 잰다.
 * 작은 사진은 없어도 저장한다. 원본이 이미 작으면 브라우저가 올리지 않는다.
 */
async function checkPhotos(
  photos: PhotoInput[],
  existing: Map<string, Sizes>,
): Promise<Result<CheckedPhoto[]>> {
  const checked: CheckedPhoto[] = [];
  for (const photo of photos) {
    const known = existing.get(photo.key);
    if (known !== undefined) {
      checked.push({ ...photo, ...known });
      continue;
    }
    const smallKey = smallKeyOf(photo.key);
    const [stat, small] = await Promise.all([statObject(photo.key), statObject(smallKey)]);
    if (!stat) return fail('사진이 올라가지 않았어요. 다시 넣어 주세요.');
    if (!acceptable(stat)) {
      await deletePhotoFiles([photo.key]);
      return fail('사진을 저장할 수 없어요. 다른 사진으로 넣어 주세요.');
    }
    // 작은 사진이 이상하면 그것만 버리고 큰 사진으로 보여 준다
    const smallOk = small !== null && acceptable(small);
    if (small && !smallOk) await deleteObjects([smallKey]);
    checked.push({ ...photo, bytes: stat.bytes, small: smallOk ? small.bytes : null });
  }
  return { ok: true, value: checked };
}

async function existingPhotos(mailId: string, dayIndex: number): Promise<Map<string, Sizes>> {
  const rows = await db()`
    select p.storage_key, p.bytes, p.small_bytes
    from photos p join cards c on c.id = p.card_id
    where c.mail_id = ${mailId}::bigint and c.day_index = ${dayIndex}`;
  return new Map(rows.map((r) => [r.storage_key as string, { bytes: Number(r.bytes), small: r.small_bytes === null ? null : Number(r.small_bytes) }]));
}

function photoColumns(photos: CheckedPhoto[]) {
  return {
    positions: photos.map((_, i) => i + 1),
    keys: photos.map((p) => p.key),
    widths: photos.map((p) => p.width),
    heights: photos.map((p) => p.height),
    bytes: photos.map((p) => p.bytes),
    smalls: photos.map((p) => p.small),
  };
}

// ---------------------------------------------------------------------------
// 쓰기
// ---------------------------------------------------------------------------

/** 캘린더는 링크를 먼저 받고 나중에 채운다. mails 한 줄만 생긴다 */
export async function createCalendar(
  input: unknown,
  now: Date = new Date(),
): Promise<Result<{ viewId: string; editId: string }>> {
  const raw = (input ?? {}) as Partial<CreateCalendarInput>;
  // 오늘은 고른 시간대의 날짜로 본다. 시간대가 틀렸으면 아래 검사에서 걸린다
  let today: DateString;
  try {
    today = todayIn(String(raw.timezone), now);
  } catch {
    return fail('기준 시간대를 확인해 주세요.');
  }
  const checked = validateCalendar(input, today);
  if (!checked.ok) return checked;
  const { theme, startDate, endDate, timezone } = checked.value;

  const viewId = newViewId();
  const editId = newEditId();
  // 종료일에서 1년 뒤의 날까지 보관한다. 그 다음 날 0시(기준 시간대)에 기한이 끝난다
  await db()`
    insert into mails (view_id, edit_key_hash, kind, theme, start_date, end_date, timezone, expires_at)
    values (${viewId}, ${hashEditId(editId)}, 'calendar', ${theme}, ${startDate}::date, ${endDate}::date, ${timezone},
            ((${endDate}::date + interval '1 year' + interval '1 day')::timestamp at time zone ${timezone}))`;
  return { ok: true, value: { viewId, editId } };
}

/** 일회성 엽서는 써서 저장해야 링크가 나온다. mails와 cards가 함께 생긴다 */
export async function createSingle(
  themeInput: unknown,
  cardInput: unknown,
): Promise<Result<{ viewId: string; editId: string }>> {
  if (themeInput !== 'christmas' && themeInput !== 'sheep-2027') return fail('테마를 골라 주세요.');
  const theme: Theme = themeInput;
  const checked = validateCard(cardInput, true);
  if (!checked.ok) return checked;
  const card = checked.value;
  const photos = await checkPhotos(card.photos, new Map());
  if (!photos.ok) return photos;

  const viewId = newViewId();
  const editId = newEditId();
  const cols = photoColumns(photos.value);
  const sql = db();
  try {
    await sql.transaction([
      // 만든 날에서 1년 뒤의 날까지 보관한다
      sql`
        insert into mails (view_id, edit_key_hash, kind, theme, expires_at)
        values (${viewId}, ${hashEditId(editId)}, 'single', ${theme}, now() + interval '1 year' + interval '1 day')`,
      sql`
        insert into cards (mail_id, kind, day_index, title, letter, card_date,
                           song_track_id, song_title, song_artist, song_preview_url, song_store_url)
        select id, 'day', 1, ${card.title}, ${card.letter}, ${card.cardDate}::date,
               ${card.song.trackId}, ${card.song.title}, ${card.song.artist}, ${card.song.previewUrl}, ${card.song.storeUrl}
        from mails where view_id = ${viewId}`,
      sql`
        insert into photos (card_id, position, storage_key, width, height, bytes, small_bytes)
        select c.id, t.position, t.key, t.width, t.height, t.bytes, t.small
        from cards c join mails m on m.id = c.mail_id,
             unnest(${cols.positions}::int[], ${cols.keys}::text[], ${cols.widths}::int[], ${cols.heights}::int[], ${cols.bytes}::int[], ${cols.smalls}::int[])
               as t(position, key, width, height, bytes, small)
        where m.view_id = ${viewId} and c.day_index = 1`,
    ]);
  } catch (error) {
    return photoConflict(error);
  }
  return { ok: true, value: { viewId, editId } };
}

/** 같은 사진 파일을 다른 엽서가 이미 쓰고 있으면 겹침 오류가 난다 */
function photoConflict(error: unknown): { ok: false; error: string } {
  if ((error as { code?: string }).code === '23505') return fail('사진을 저장할 수 없어요. 다시 넣어 주세요.');
  throw error;
}

/**
 * 하루 칸 하나나 일회성 엽서를 저장한다. 이미 있으면 덮어쓴다.
 * dayIndex는 캘린더의 몇 번째 칸인지(1부터)이고, 일회성 엽서는 1이다.
 */
export async function saveCard(editId: string, dayIndex: number, input: unknown): Promise<Result<null>> {
  const mail = await findMailByEditId(editId);
  if (!mail) return fail(NOT_FOUND);
  const single = mail.kind === 'single';
  const max = single ? 1 : dayCount(mail.start_date!, mail.end_date!);
  if (!Number.isInteger(dayIndex) || dayIndex < 1 || dayIndex > max) return fail('없는 칸이에요.');

  const checked = validateCard(input, single);
  if (!checked.ok) return checked;
  const card = checked.value;
  const before = await existingPhotos(mail.id, dayIndex);
  const photos = await checkPhotos(card.photos, before);
  if (!photos.ok) return photos;

  const cols = photoColumns(photos.value);
  const sql = db();
  try {
    await sql.transaction([
      sql`
        insert into cards (mail_id, kind, day_index, title, letter, card_date,
                           song_track_id, song_title, song_artist, song_preview_url, song_store_url)
        values (${mail.id}::bigint, 'day', ${dayIndex}, ${card.title}, ${card.letter}, ${card.cardDate}::date,
                ${card.song.trackId}, ${card.song.title}, ${card.song.artist}, ${card.song.previewUrl}, ${card.song.storeUrl})
        on conflict (mail_id, day_index) do update set
          title = excluded.title, letter = excluded.letter, card_date = excluded.card_date,
          song_track_id = excluded.song_track_id, song_title = excluded.song_title, song_artist = excluded.song_artist,
          song_preview_url = excluded.song_preview_url, song_store_url = excluded.song_store_url,
          updated_at = now()`,
      ...replacePhotos(mail.id, dayIndex, cols),
      sql`update mails set updated_at = now() where id = ${mail.id}::bigint`,
    ]);
  } catch (error) {
    return photoConflict(error);
  }
  await deletePhotoFiles(removedKeys(before, cols.keys));
  return { ok: true, value: null };
}

/**
 * 마지막 선물을 저장한다. 사진이나 편지 가운데 하나만 있어도 된다.
 * 둘 다 비워서 저장하면 선물을 뺀다. 그러면 받는 사람에게 선물 띠가 보이지 않는다.
 */
export async function saveGift(editId: string, input: unknown): Promise<Result<null>> {
  const mail = await findMailByEditId(editId);
  if (!mail) return fail(NOT_FOUND);
  if (mail.kind !== 'calendar') return fail('엽서 한 장에는 마지막 선물이 없어요.');

  const checked = validateGift(input);
  if (!checked.ok) return checked;
  const gift = checked.value;
  const before = await existingPhotos(mail.id, 0);
  const sql = db();

  if (!gift.letter && gift.photos.length === 0) {
    await sql.transaction([
      sql`delete from cards where mail_id = ${mail.id}::bigint and day_index = 0`,
      sql`update mails set updated_at = now() where id = ${mail.id}::bigint`,
    ]);
    await deletePhotoFiles([...before.keys()]);
    return { ok: true, value: null };
  }

  const photos = await checkPhotos(gift.photos, before);
  if (!photos.ok) return photos;
  const cols = photoColumns(photos.value);
  try {
    await sql.transaction([
      sql`
        insert into cards (mail_id, kind, day_index, letter)
        values (${mail.id}::bigint, 'gift', 0, ${gift.letter})
        on conflict (mail_id, day_index) do update set letter = excluded.letter, updated_at = now()`,
      ...replacePhotos(mail.id, 0, cols),
      sql`update mails set updated_at = now() where id = ${mail.id}::bigint`,
    ]);
  } catch (error) {
    return photoConflict(error);
  }
  await deletePhotoFiles(removedKeys(before, cols.keys));
  return { ok: true, value: null };
}

/** 엽서의 사진 줄을 모두 지우고 새 순서대로 다시 넣는다 */
function replacePhotos(mailId: string, dayIndex: number, cols: ReturnType<typeof photoColumns>) {
  const sql = db();
  return [
    sql`
      delete from photos
      where card_id = (select id from cards where mail_id = ${mailId}::bigint and day_index = ${dayIndex})`,
    sql`
      insert into photos (card_id, position, storage_key, width, height, bytes, small_bytes)
      select c.id, t.position, t.key, t.width, t.height, t.bytes, t.small
      from cards c,
           unnest(${cols.positions}::int[], ${cols.keys}::text[], ${cols.widths}::int[], ${cols.heights}::int[], ${cols.bytes}::int[], ${cols.smalls}::int[])
             as t(position, key, width, height, bytes, small)
      where c.mail_id = ${mailId}::bigint and c.day_index = ${dayIndex}`,
  ];
}

function removedKeys(before: Map<string, Sizes>, after: string[]): string[] {
  const kept = new Set(after);
  return [...before.keys()].filter((key) => !kept.has(key));
}

/** 만든 사람이 직접 지운다. 엽서와 사진 파일까지 모두 지우고 되돌릴 수 없다 */
export async function deleteMail(editId: string): Promise<Result<null>> {
  const mail = await findMailByEditId(editId);
  if (!mail) return fail(NOT_FOUND);
  await removeMails([mail.id]);
  return { ok: true, value: null };
}

async function removeMails(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const sql = db();
  const rows = await sql`
    select p.storage_key
    from photos p join cards c on c.id = p.card_id
    where c.mail_id = any(${ids}::bigint[])`;
  await sql`delete from mails where id = any(${ids}::bigint[])`;
  await deletePhotoFiles(rows.map((r) => r.storage_key as string));
  return rows.length;
}

// ---------------------------------------------------------------------------
// 정리 작업 (하루에 한 번)
// ---------------------------------------------------------------------------

/** 주인 없는 파일은 올린 지 이만큼 지나야 지운다. 지금 쓰고 있는 엽서의 사진을 지우지 않으려는 것이다 */
const ORPHAN_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * 보관 기한이 지난 것을 지운다.
 * - expires_at이 지난 캘린더와 엽서
 * - 한 칸도 채우지 않은 채 종료일에서 30일이 지난 캘린더
 * - 올리기만 하고 엽서에 저장하지 않은 사진 파일 (하루가 지난 것)
 */
export async function cleanup(now: Date = new Date()): Promise<{ mails: number; photos: number; orphans: number }> {
  const sql = db();
  const expired = await sql`
    select m.id::text
    from mails m
    where m.expires_at <= ${now.toISOString()}::timestamptz
       or (m.kind = 'calendar'
           and not exists (select 1 from cards c where c.mail_id = m.id)
           and ((m.end_date + interval '31 days')::timestamp at time zone m.timezone) <= ${now.toISOString()}::timestamptz)`;
  const ids = expired.map((r) => r.id as string);
  const photos = await removeMails(ids);

  // 작은 사진 파일도 주인이 있는 파일이다
  const known = new Set((await sql`select storage_key from photos`).flatMap((r) => [r.storage_key as string, smallKeyOf(r.storage_key as string)]));
  const orphans = (await listObjects())
    .filter((o) => !known.has(o.key) && now.getTime() - o.lastModified.getTime() > ORPHAN_AGE_MS)
    .map((o) => o.key);
  await deleteObjects(orphans);

  return { mails: ids.length, photos, orphans: orphans.length };
}
