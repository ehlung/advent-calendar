-- 표 세 개를 만든다. 설명은 docs/04-데이터구조.md에 있다.
-- 글자 수(제목 12자, 편지 500자와 1000자)는 서버 코드에서 검사하고, 여기에는 바이트 상한만 둔다.

create table mails (
  id            bigint generated always as identity primary key,
  view_id       text not null unique,
  edit_key_hash text not null unique,
  kind          text not null check (kind in ('calendar', 'single')),
  theme         text not null check (theme in ('christmas', 'sheep-2027')),
  start_date    date,
  end_date      date,
  timezone      text,
  expires_at    timestamptz not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- 캘린더는 기간과 시간대가 있고 31일 이내다. 일회성 엽서는 셋 다 비운다.
  constraint mails_period check (
    (kind = 'calendar'
      and start_date is not null and end_date is not null and timezone is not null
      and end_date >= start_date and end_date - start_date <= 30)
    or
    (kind = 'single'
      and start_date is null and end_date is null and timezone is null)
  )
);

create index mails_expires_at_idx on mails (expires_at);

create table cards (
  id               bigint generated always as identity primary key,
  mail_id          bigint not null references mails (id) on delete cascade,
  kind             text not null check (kind in ('day', 'gift')),
  day_index        smallint not null,
  title            text,
  letter           text,
  card_date        date,
  song_track_id    bigint,
  song_title       text,
  song_artist      text,
  song_preview_url text,
  song_store_url   text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint cards_mail_day_unique unique (mail_id, day_index),
  -- 하루 칸은 1~31번, 마지막 선물은 0번이다.
  constraint cards_day_index check (
    (kind = 'day' and day_index between 1 and 31)
    or (kind = 'gift' and day_index = 0)
  ),
  -- 하루 칸은 제목, 편지, 노래가 모두 있다. 마지막 선물은 제목과 노래를 비운다.
  constraint cards_content check (
    (kind = 'day'
      and title is not null and letter is not null
      and song_track_id is not null and song_title is not null
      and song_artist is not null and song_preview_url is not null)
    or
    (kind = 'gift'
      and title is null and card_date is null
      and song_track_id is null and song_title is null and song_artist is null
      and song_preview_url is null and song_store_url is null)
  ),
  constraint cards_title_bytes check (title is null or octet_length(title) <= 1024),
  constraint cards_letter_bytes check (letter is null or octet_length(letter) <= 32768)
);

create table photos (
  id          bigint generated always as identity primary key,
  card_id     bigint not null references cards (id) on delete cascade,
  position    smallint not null check (position between 1 and 3),
  storage_key text not null unique,
  width       integer not null check (width > 0),
  height      integer not null check (height > 0),
  bytes       integer not null check (bytes > 0 and bytes <= 5242880),
  created_at  timestamptz not null default now(),
  constraint photos_card_position_unique unique (card_id, position)
);
