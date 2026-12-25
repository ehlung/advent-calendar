'use client';

// 받는 사람이 보는 엽서 한 장. 봉투를 누르면 덮개가 열리고 엽서가 올라온 뒤 엽서 화면으로 바뀐다.
import { useEffect, useRef, useState } from 'react';
import { MakeLink } from '@/components/calendar/chrome';
import { startPreview, usePreview } from '@/components/player/usePreview';
import { ENVELOPE, Envelope, EnvelopeDecor } from '@/components/postcard/Envelope';
import { Scaled, fitStage } from '@/components/postcard/Fit';
import { CardStage, DeskStage, stageMinH } from '@/components/postcard/Postcard';
import { BackToEdit, useEditHref } from '@/components/viewer/BackToEdit';
import { cardMeta } from '@/lib/cardMeta';
import { todayIn } from '@/lib/dates';
import { deviceOf } from '@/lib/layout';
import { useWindowSize } from '@/lib/useWindowSize';
import { CARD_BG, VIEW } from '@/themes/tokens';
import type { ViewData } from '@/types/mail';

type Data = Extract<ViewData, { kind: 'single' }>;

/** 덮개가 넘어가고 엽서가 올라오는 데 걸리는 시간 */
const OPEN_MS = 1700;

export function ViewSingle({ data }: { data: Data }) {
  const { theme, card } = data;
  const v = VIEW[theme];
  const win = useWindowSize();
  const [stage, setStage] = useState<'closed' | 'open' | 'card'>('closed');
  const timer = useRef<number | null>(null);
  const player = usePreview(card.song.previewUrl);
  const editHref = useEditHref();

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const root = { position: 'fixed', inset: 0, overflow: 'hidden', ...CARD_BG[theme], color: v.cardColor, fontFamily: v.cardFont } as const;
  if (!win) return <div data-tint={CARD_BG[theme].backgroundColor} style={root} />;

  const open = () => {
    if (stage !== 'closed') return;
    // 봉투를 누르는 순간에 노래를 시작한다. 엽서가 나온 뒤에 시작하면 브라우저가 막는다
    startPreview(card.song.previewUrl);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStage('card');
      return;
    }
    setStage('open');
    timer.current = window.setTimeout(() => setStage('card'), OPEN_MS);
  };

  const device = deviceOf(win.w);
  const meta = cardMeta(theme, card.cardDate ?? todayIn('Asia/Seoul'));
  const props = { theme, card, ...meta, player };
  const cls = `s-${stage}`;

  // 봉투: 390x844 좌표로 그린 것을 키워서 내용의 가운데가 화면 가운데에 오게 놓는다
  const e = ENVELOPE[theme];
  const s = Math.min(win.w / 390, win.h / e.range, 1.6);
  const envLeft = Math.round((win.w - 390 * s) / 2);
  const envTop = Math.round(win.h / 2 - (s * (e.top + e.bottom)) / 2);

  const more = <MakeLink color={v.accent} />;
  let cardLayer;
  if (device === 'desktop') {
    const scale = Math.min(win.w / 1280, (win.h - 24) / 776, 1.5);
    cardLayer = (
      <>
        <div style={{ minHeight: '100%', paddingTop: 24, display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
          <Scaled w={1280} h={800} scale={scale}>
            <DeskStage {...props} />
          </Scaled>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 16, height: 28, display: 'flex', justifyContent: 'center' }}>{more}</div>
      </>
    );
  } else if (device === 'tablet') {
    const fit = fitStage(win.w - 80, win.h - 50 - 22 - 28 - 12, stageMinH(theme, card.photos), 1.38, 0.5);
    cardLayer = (
      <div style={{ minHeight: '100%', padding: '50px 40px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', gap: 22 }}>
        <Scaled w={350} h={fit.h} scale={fit.scale}>
          <CardStage {...props} h={fit.h} />
        </Scaled>
        <div style={{ height: 28, flexShrink: 0, display: 'flex', justifyContent: 'center' }}>{more}</div>
      </div>
    );
  } else {
    const fit = fitStage(win.w - 40, win.h - 12 - 16 - 8 - 8 - 28 - 12, stageMinH(theme, card.photos), 1.25);
    cardLayer = (
      <div style={{ minHeight: '100%', padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ height: 16, flexShrink: 0 }} />
        <div style={{ minHeight: win.h - 12 - 16 - 8 - 8 - 28 - 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Scaled w={350} h={fit.h} scale={fit.scale}>
            <CardStage {...props} h={fit.h} />
          </Scaled>
        </div>
        <div style={{ height: 28, flexShrink: 0, display: 'flex', justifyContent: 'center' }}>{more}</div>
      </div>
    );
  }

  return (
    <div data-tint={CARD_BG[theme].backgroundColor} style={root}>
      {/* 컴퓨터 무대는 아래쪽 빈 여백이 화면 밖으로 조금 나가게 놓는다. 스크롤되지 않게 잘라 낸다. */}
      <div className={`cardlayer ${cls}`} style={{ position: 'absolute', inset: 0, overflowX: 'hidden', overflowY: device === 'desktop' ? 'hidden' : 'auto' }}>
        {cardLayer}
      </div>
      <div className={`scene ${cls}`} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <EnvelopeDecor theme={theme} k={device === 'desktop' ? 1.25 : device === 'tablet' ? 1.4 : 1} />
        <div style={{ position: 'absolute', left: envLeft, top: envTop, width: 390, height: 844, transform: `scale(${s})`, transformOrigin: '0 0' }}>
          <Envelope theme={theme} onOpen={open} mon={meta.postmark.mon} day={meta.postmark.day} dateText={meta.headRight} photoUrl={card.photos[0]?.url ?? null} />
        </div>
      </div>
      {editHref && <BackToEdit href={editHref} style={{ position: 'absolute', left: device === 'phone' ? 20 : 32, top: device === 'phone' ? 2 : 16, zIndex: 5 }} />}
    </div>
  );
}
