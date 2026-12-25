'use client';

// 받는 사람이 보는 캘린더. 열린 칸을 누르면 엽서가 뜬다(주소에 ?d=N, 마지막 선물은 ?gift=1).
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { CalendarHead, GiftBand, Grid, MakeLink, Progress, frameOf, giftHeight, headHeight } from '@/components/calendar/chrome';
import { startPreview, usePreview } from '@/components/player/usePreview';
import { GiftStage } from '@/components/postcard/Gift';
import { CardStage, DeskStage, stageMinH } from '@/components/postcard/Postcard';
import { BackToEdit, useEditHref } from '@/components/viewer/BackToEdit';
import { StageFrame } from '@/components/viewer/StageFrame';
import { cardMeta, era } from '@/lib/cardMeta';
import { diffDays, formatDotted, formatMonthDay, parts } from '@/lib/dates';
import { deviceOf, padOf } from '@/lib/layout';
import { preloadImages } from '@/lib/preload';
import { useWindowSize, type WindowSize } from '@/lib/useWindowSize';
import { XmasPlaceholder, XmasStamp } from '@/themes/christmas/Stamp';
import { SheepPlaceholder, SheepTile } from '@/themes/sheep-2027/Tile';
import { CALENDAR_BG, FONT, MONTHS, VIEW } from '@/themes/tokens';
import type { CardContent, ViewData, ViewDay } from '@/types/mail';

type Data = Extract<ViewData, { kind: 'calendar' }>;
type OpenDay = ViewDay & { card: CardContent };

const isOpen = (d: ViewDay): d is OpenDay => d.state === 'open' && !!d.card;

function OpenedCard({ data, day, win, onClose, onGo }: { data: Data; day: OpenDay; win: WindowSize; onClose: () => void; onGo: (index: number) => void }) {
  const player = usePreview(day.card.song.previewUrl);
  const opens = data.days.filter(isOpen);
  const at = opens.findIndex((d) => d.index === day.index);
  const prev = opens[at - 1];
  const next = opens[at + 1];
  const props = {
    theme: data.theme,
    card: day.card,
    ...cardMeta(data.theme, day.date, day.index, data.days.length),
    player,
    nav: { onPrev: prev ? () => onGo(prev.index) : undefined, onNext: next ? () => onGo(next.index) : undefined },
  };
  return (
    <StageFrame theme={data.theme} win={win} onClose={onClose} label={`${formatMonthDay(day.date)} 엽서`} minH={stageMinH(data.theme, day.card.photos)} desk={<DeskStage {...props} />}>
      {(h) => <CardStage {...props} h={h} />}
    </StageFrame>
  );
}

export function ViewCalendar({ data }: { data: Data }) {
  const { theme, days } = data;
  const v = VIEW[theme];
  const win = useWindowSize();
  const params = useSearchParams();
  const pathname = usePathname();
  const pushed = useRef(false);
  const editHref = useEditHref();

  const open = (query: string) => {
    pushed.current = true;
    window.history.pushState(null, '', `${pathname}?${query}`);
  };
  const close = () => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, '', pathname);
    }
  };
  // 이전, 다음으로 넘길 때는 기록을 쌓지 않는다. 뒤로 가면 바로 캘린더가 나온다
  // 넘기는 순간에 그 엽서의 노래를 시작한다
  const go = (index: number) => {
    const next = days.find((d) => d.index === index);
    if (next && isOpen(next)) startPreview(next.card.song.previewUrl);
    window.history.replaceState(null, '', `${pathname}?d=${index}`);
  };

  const total = days.length;
  const opened = days.filter(isOpen);
  // 가장 최근에 열린 칸은 바로 눌러 볼 가능성이 높아서 첫 사진을 미리 받아 둔다
  const latest = opened[opened.length - 1]?.card.photos[0]?.url;
  useEffect(() => {
    if (latest) preloadImages([latest]);
  }, [latest]);
  const device = win ? deviceOf(win.w) : 'phone';
  const desk = device === 'desktop';
  const pad = padOf(device);
  const headH = headHeight(theme, device);
  const giftH = giftHeight(theme);
  const hasGift = data.gift.state !== 'none';
  const tailH = hasGift ? giftH : 28;
  // 격자를 뺀 나머지의 높이: 위아래 여백, 머리말, 진행 막대, 선물 띠, "나도 만들기", 그 사이의 틈
  // 만든 사람에게는 맨 위에 "편집으로" 줄이 하나 더 있다. 위 여백 24px 안으로 20px 올려 놓아서 40px만 더 든다
  const BACK = editHref ? 40 : 0;
  const chrome = BACK + (desk ? 48 + headH + tailH + 32 : 36 + headH + 28 + (hasGift ? giftH + 16 : 0) + 28 + 48);
  const frame = win ? frameOf(total, win, device, chrome) : null;

  const band =
    data.gift.state === 'open' ? (
      <GiftBand theme={theme} state="open" text="눌러서 열어 보세요" width={desk ? 480 : undefined} onClick={() => open('gift=1')} label="마지막 선물 열기" />
    ) : data.gift.state === 'locked' ? (
      <GiftBand theme={theme} state="locked" text={`${formatMonthDay(data.endDate)}에 열려요`} width={desk ? 480 : undefined} />
    ) : null;

  const picked = opened.find((d) => String(d.index) === params.get('d'));
  const gift = params.get('gift') === '1' && data.gift.state === 'open' ? data.gift.content : null;

  return (
    <div data-tint={CALENDAR_BG[theme].backgroundColor} style={{ minHeight: 'var(--app-h, 100svh)', ...CALENDAR_BG[theme], fontFamily: v.font, fontSize: 15, lineHeight: '22px', color: v.color }}>
      <div style={{ minHeight: 'var(--app-h, 100svh)', width: '100%', maxWidth: 1500, margin: '0 auto', padding: `24px ${pad}px ${desk ? 24 : 12}px`, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {editHref && (
          <div style={{ height: 44, flexShrink: 0, marginTop: -20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <BackToEdit href={editHref} />
            <span style={{ fontFamily: FONT.dodum, fontSize: 13, lineHeight: '18px', opacity: 0.8, whiteSpace: 'nowrap' }}>받는 사람이 보는 화면</span>
          </div>
        )}
        {desk ? (
          <div style={{ height: headH, flexShrink: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 40 }}>
            <CalendarHead theme={theme} device={device} start={data.startDate} end={data.endDate} />
            <div style={{ width: 320, flexShrink: 0, paddingBottom: 4, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Progress theme={theme} device={device} open={opened.length} total={total} start={data.startDate} end={data.endDate} />
            </div>
          </div>
        ) : (
          <>
            <CalendarHead theme={theme} device={device} start={data.startDate} end={data.endDate} />
            <div style={{ height: 28, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: theme === 'christmas' ? 6 : 8 }}>
              <Progress theme={theme} device={device} open={opened.length} total={total} start={data.startDate} end={data.endDate} />
            </div>
          </>
        )}
        {frame && (
          <Grid frame={frame}>
            {frame.geo.tiles.map((tile, i) => {
              const d = days[i];
              const { month, day } = parts(d.date);
              const when = formatMonthDay(d.date);
              const dot = `${month}.${day}`;
              if (isOpen(d)) {
                const today = d.date === data.today;
                const onClick = () => {
                  // 칸을 누르는 순간에 노래를 시작한다
                  startPreview(d.card.song.previewUrl);
                  open(`d=${d.index}`);
                };
                const onWarm = () => preloadImages(d.card.photos.map((p) => p.url));
                const label = `${when} 엽서 열기${today ? ' (오늘)' : ''}`;
                return theme === 'christmas' ? (
                  <XmasStamp key={d.index} tile={tile} index={i} day={day} mon={MONTHS[month - 1]} today={today} onClick={onClick} onWarm={onWarm} label={label} />
                ) : (
                  <SheepTile key={d.index} tile={tile} order={i + 1} text={dot} today={today} onClick={onClick} onWarm={onWarm} label={label} />
                );
              }
              if (d.state === 'locked') {
                const left = diffDays(data.today, d.date);
                // 12px 글자로 "N일 뒤 열려요"가 한 줄에 들어가지 않는 좁은 칸에서는 "열려요"를 뺀다
                const roomy = tile.wpx - 11 >= (left >= 10 ? 77 : 69);
                const text = left <= 1 ? '내일 열려요' : theme === 'christmas' && roomy ? `${left}일 뒤 열려요` : `${left}일 뒤`;
                const label = `${when} 칸, ${left <= 1 ? '내일 열려요' : `${left}일 뒤에 열려요`}`;
                return theme === 'christmas' ? <XmasPlaceholder key={d.index} tile={tile} day={day} label={label} text={text} /> : <SheepPlaceholder key={d.index} tile={tile} text={dot} label={label} note={text} />;
              }
              const label = `${when} 칸, 아직 준비 중이에요`;
              return theme === 'christmas' ? <XmasPlaceholder key={d.index} tile={tile} day={day} label={label} text="준비 중" pending /> : <SheepPlaceholder key={d.index} tile={tile} text={dot} label={label} note="준비 중" pending />;
            })}
          </Grid>
        )}
        {desk ? (
          <div style={{ position: 'relative', height: tailH, flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
            {band}
            <div style={{ position: 'absolute', right: 0, bottom: 0, height: 28, display: 'flex' }}>
              <MakeLink color={v.accent} style={{ padding: '0 0 0 12px' }} />
            </div>
          </div>
        ) : (
          <>
            {band}
            <div style={{ height: 28, flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
              <MakeLink color={v.accent} />
            </div>
          </>
        )}
      </div>
      {win && picked && <OpenedCard key={picked.index} data={data} day={picked} win={win} onClose={close} onGo={go} />}
      {win && gift && (
        <StageFrame theme={theme} win={win} onClose={close} label="마지막 선물" minH={600}>
          {(h) => <GiftStage theme={theme} gift={gift} h={h} dateText={theme === 'christmas' ? formatDotted(data.endDate) : era(data.endDate)} countText={`${total} / ${total}`} />}
        </StageFrame>
      )}
    </div>
  );
}
