'use client';

// 편집 캘린더. 받는 사람 캘린더와 같은 칸 배치에, 채운 칸은 색 그대로이고 빈 칸은 회색에 "쓰기"가 붙는다.
// 칸을 누르면 그 칸의 쓰기 화면으로 바뀐다(주소에 ?day=N, 마지막 선물은 ?gift=1).
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { saveCardAction, saveGiftAction } from '@/app/actions';
import { GiftBand, Grid, frameOf, giftHeight } from '@/components/calendar/chrome';
import { CardEditor, EditorHeader } from '@/components/editor/CardEditor';
import { LinkSheet } from '@/components/editor/LinkSheet';
import { DraftCard, DraftGift } from '@/components/editor/Preview';
import { formatMonthDay, parts, weekday } from '@/lib/dates';
import { deviceOf, padOf } from '@/lib/layout';
import { saveMine } from '@/lib/mine';
import { useWindowSize } from '@/lib/useWindowSize';
import { Lines } from '@/components/ui/shell';
import { XmasStamp } from '@/themes/christmas/Stamp';
import { SheepTile } from '@/themes/sheep-2027/Tile';
import { CALENDAR_BG, FONT, MONTHS, UI, VIEW } from '@/themes/tokens';
import type { EditData } from '@/types/mail';

type Data = Extract<EditData, { kind: 'calendar' }>;

export function EditCalendar({ editId, data }: { editId: string; data: Data }) {
  const { theme, days } = data;
  const ui = UI[theme];
  const win = useWindowSize();
  const params = useSearchParams();
  const pathname = usePathname();
  const pushed = useRef(false);
  const [sheet, setSheet] = useState(false);

  const total = days.length;
  const filled = days.filter((d) => d.card).length;

  // 이 기기에서 만든 것 목록에 채운 칸 수를 맞춰 둔다
  useEffect(() => {
    saveMine({ editId, viewId: data.viewId, kind: 'calendar', theme, startDate: data.startDate, endDate: data.endDate, filled, total });
  }, [editId, data.viewId, theme, data.startDate, data.endDate, filled, total]);

  const open = (query: string) => {
    pushed.current = true;
    window.history.pushState(null, '', `${pathname}?${query}`);
    window.scrollTo(0, 0);
  };
  const close = () => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, '', pathname);
    }
  };

  const day = days.find((d) => String(d.index) === params.get('day'));
  if (day) {
    return (
      <CardEditor
        key={`day-${day.index}`}
        theme={theme}
        mode="day"
        editId={editId}
        initial={day.card}
        header={(leave) => <EditorHeader back="캘린더" onBack={() => leave(close)} title={`${formatMonthDay(day.date)} ${weekday(day.date)}요일`} />}
        preview={(draft) => <DraftCard theme={theme} draft={draft} date={day.date} index={day.index} total={total} />}
        onSave={(input) => saveCardAction(editId, day.index, input)}
        onSaved={close}
      />
    );
  }
  if (params.get('gift') === '1') {
    return (
      <CardEditor
        key="gift"
        theme={theme}
        mode="gift"
        editId={editId}
        initial={data.gift}
        header={(leave) => <EditorHeader back="캘린더" onBack={() => leave(close)} title="마지막 선물" />}
        preview={(draft) => <DraftGift theme={theme} draft={draft} endDate={data.endDate} total={total} />}
        onSave={(input) => saveGiftAction(editId, input)}
        onSaved={close}
      />
    );
  }

  const device = win ? deviceOf(win.w) : 'phone';
  const desk = device === 'desktop';
  const pad = padOf(device);
  const BAR = desk ? 72 : 112;
  const HINT = device === 'phone' ? 40 : 20;
  const frame = win ? frameOf(total, win, device, BAR + 16 + HINT + 12 + 16 + giftHeight(theme) + 24) : null;

  const title = <h1 style={{ margin: 0, flexShrink: 0, ...ui.heading, color: ui.accent }}>엽서 채우기</h1>;
  const actions = (
    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
      <Link href={`/c/${data.viewId}`} style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 8px', fontSize: 14, color: ui.ink }}>
        미리 보기
      </Link>
      <button type="button" onClick={() => setSheet(true)} style={{ height: 44, padding: '0 0 0 8px', border: 'none', background: 'none', color: ui.ink, fontSize: 14, textDecoration: 'underline' }}>
        전달 링크
      </button>
    </div>
  );
  const count = (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, lineHeight: '18px' }}>
        <span>
          {total}칸 중 {filled}칸을 채웠어요
        </span>
        <span style={{ fontFamily: FONT.elite }}>
          {filled} / {total}
        </span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: ui.line }}>
        <div style={{ width: `${total ? Math.round((filled / total) * 100) : 0}%`, height: 6, borderRadius: 3, background: ui.accent }} />
      </div>
    </>
  );
  const bar = desk ? (
    <div style={{ height: BAR, flexShrink: 0, padding: `0 ${pad}px`, background: ui.paper, color: ui.ink, display: 'flex', alignItems: 'center', gap: 40, boxShadow: '0 2px 6px rgba(60,0,0,.35)' }}>
      {title}
      <div style={{ width: 360, display: 'flex', flexDirection: 'column', gap: 6 }}>{count}</div>
      <div style={{ flexGrow: 1 }} />
      {actions}
    </div>
  ) : (
    <div style={{ height: BAR, flexShrink: 0, padding: `8px ${pad}px 0`, background: ui.paper, color: ui.ink, display: 'flex', flexDirection: 'column', gap: 4, boxShadow: '0 2px 6px rgba(60,0,0,.35)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44 }}>
        {title}
        {actions}
      </div>
      {count}
    </div>
  );

  return (
    <div data-tint={CALENDAR_BG[theme].backgroundColor} style={{ minHeight: 'var(--app-h, 100svh)', display: 'flex', flexDirection: 'column', ...CALENDAR_BG[theme], fontFamily: FONT.dodum, fontSize: 15, lineHeight: '22px', color: VIEW[theme].color }}>
      {bar}
      <div style={{ flexGrow: 1, width: '100%', maxWidth: 1500, margin: '0 auto', padding: `16px ${pad}px 24px`, display: 'flex', flexDirection: 'column' }}>
        <p className="keep" style={{ margin: '0 0 12px', minHeight: HINT, flexShrink: 0, fontSize: 13, lineHeight: '20px' }}><Lines>회색 칸은 아직 비어 있어요. 칸을 눌러 편지, 사진, 노래를 넣어요. 순서는 상관없어요.</Lines></p>
        {frame && (
          <div style={{ fontFamily: VIEW[theme].font, display: 'flex', flexDirection: 'column', alignItems: frame.small ? 'center' : undefined }}>
            <Grid frame={frame}>
              {frame.geo.tiles.map((tile, i) => {
                const d = days[i];
                const { month, day: dd } = parts(d.date);
                const label = `${formatMonthDay(d.date)} 엽서 ${d.card ? '고치기' : '쓰기 (아직 비어 있음)'}`;
                const onClick = () => open(`day=${d.index}`);
                return theme === 'christmas' ? (
                  <XmasStamp key={d.index} tile={tile} index={i} day={dd} mon={MONTHS[month - 1]} onClick={onClick} label={label} empty={!d.card} />
                ) : (
                  <SheepTile key={d.index} tile={tile} order={i + 1} text={`${month}.${dd}`} onClick={onClick} label={label} empty={!d.card} />
                );
              })}
            </Grid>
            <div style={{ height: 16, flexShrink: 0 }} />
            <GiftBand
              theme={theme}
              state={data.gift ? 'filled' : 'empty'}
              text={data.gift ? '넣어 두었어요. 눌러서 고칠 수 있어요' : '비워 두면 받는 사람에게 안 보여요'}
              width={desk ? 480 : undefined}
              onClick={() => open('gift=1')}
              label={data.gift ? '마지막 선물 고치기' : '마지막 선물 넣기 (아직 비어 있음)'}
            />
          </div>
        )}
      </div>
      {sheet && <LinkSheet ui={ui} kind="calendar" editId={editId} viewId={data.viewId} keepUntil={data.keepUntil} emptyCount={total - filled} onClose={() => setSheet(false)} />}
    </div>
  );
}
