'use client';

// 만들기 흐름. 1 형식과 기간, 2 테마, 3 링크 받기.
// 캘린더는 링크를 먼저 받고 나중에 채운다. 엽서 한 장은 3단계에서 써서 저장해야 링크가 나온다.
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createCalendarAction, createSingleAction } from '@/app/actions';
import { CardEditor } from '@/components/editor/CardEditor';
import { DraftCard } from '@/components/editor/Preview';
import { RedEnvelope } from '@/components/home/HomeArt';
import { BackIcon, CheckIcon, PeopleIcon } from '@/components/ui/icons';
import { KeepNote, LinkRow, LostWarning, Topbar, useOrigin } from '@/components/ui/paper';
import { H1, Lines, PaperPage, disabled, fieldStyle, labelStyle, primary, secondary } from '@/components/ui/shell';
import { addDays, addYears, dayCount, diffDays, formatFull, isDateString, todayIn } from '@/lib/dates';
import { saveMine } from '@/lib/mine';
import { LIMITS } from '@/lib/text';
import { XmasStamp } from '@/themes/christmas/Stamp';
import { Bok, Sheep } from '@/themes/sheep-2027/Tile';
import { CALENDAR_BG, FONT, UI } from '@/themes/tokens';
import type { CardInput, MailKind, Theme } from '@/types/mail';

const U = UI.christmas;

const ZONES: [string, string][] = [
  ['Asia/Seoul', '한국 시간 (서울)'],
  ['Asia/Tokyo', '일본 시간 (도쿄)'],
  ['America/Los_Angeles', '미국 서부 시간 (로스앤젤레스)'],
  ['America/New_York', '미국 동부 시간 (뉴욕)'],
  ['Europe/London', '영국 시간 (런던)'],
  ['Europe/Paris', '중부 유럽 시간 (파리)'],
  ['Australia/Sydney', '호주 동부 시간 (시드니)'],
];

const noop = () => () => {};
const useMounted = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

function Option({ on, onClick, name, desc }: { on: boolean; onClick: () => void; name: string; desc: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 72, width: '100%', padding: on ? '11.5px 13.5px' : '12px 14px', border: on ? `2px solid ${U.accent}` : `1.5px solid ${U.ink}`, borderRadius: 10, background: U.field, color: U.ink, textAlign: 'left' }}>
      <span aria-hidden="true" style={{ width: 20, height: 20, flexShrink: 0, borderRadius: '50%', border: on ? `6px solid ${U.accent}` : `1.5px solid ${U.ink}`, background: U.field }} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 16, lineHeight: '22px' }}>{name}</span>
        <span style={{ fontSize: 13, lineHeight: '18px', color: U.sub }}>{desc}</span>
      </span>
    </button>
  );
}

const tile = (c: number) => ({ r: 0, c, w: 1, h: 1, t: 's' as const, wpx: 70, hpx: 80 });

function ThemeArt({ theme, kind }: { theme: Theme; kind: MailKind }) {
  const x = theme === 'christmas';
  if (kind === 'single') {
    return (
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, height: 80, filter: 'drop-shadow(0 2px 3px rgba(40,0,0,.45))' }}>
        {x ? (
          <>
            <RedEnvelope width={124} />
            <svg viewBox="0 0 58 80" width="58" height="80" style={{ transform: 'rotate(5deg)' }}>
              <rect width="58" height="80" fill="#FBF3E1" />
              <rect x="4" y="4" width="50" height="72" fill="none" stroke="#C8372D" />
              <rect x="8" y="8" width="42" height="30" fill="#DCCBA8" />
              <rect x="8" y="43" width="26" height="6" rx="3" fill="#C8372D" />
              <path d="M8 56h42M8 62h42M8 68h28" stroke="#B79F78" strokeWidth="2" />
            </svg>
          </>
        ) : (
          <>
            <svg viewBox="0 0 52 80" width="52" height="80" style={{ transform: 'rotate(3deg)' }}>
              <rect width="52" height="80" rx="2" fill="#B5201F" />
              <rect x="3.5" y="3.5" width="45" height="73" rx="3" fill="none" stroke="#E8C98A" />
              <path d="M0 8Q26 34 52 8" fill="#C42725" stroke="#E8C98A" />
              <rect x="14" y="46" width="24" height="5" rx="2.5" fill="#E8C98A" />
              <rect x="19" y="56" width="14" height="3" rx="1.5" fill="#E8C98A" />
            </svg>
            <svg viewBox="0 0 58 80" width="58" height="80" style={{ transform: 'rotate(-4deg)' }}>
              <rect width="58" height="80" fill="#F4EDE0" />
              <rect x="4" y="4" width="50" height="72" fill="none" stroke="#B5201F" />
              <rect x="8" y="8" width="42" height="30" fill="#D9CCB8" />
              <rect x="8" y="43" width="22" height="6" fill="#B5201F" />
              <rect x="42" y="42" width="8" height="8" rx="1" fill="#B5201F" />
              <path d="M8 56h42M8 62h42M8 68h28" stroke="#B9AA94" strokeWidth="2" />
            </svg>
          </>
        )}
      </span>
    );
  }
  return (
    <span style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gridAutoRows: 80, gap: 10, width: 310, maxWidth: '100%', margin: '0 auto' }}>
      {[0, 1, 2, 3].map((c) => {
        if (x) return <XmasStamp key={c} tile={tile(c)} index={[0, 1, 2, 5][c]} day={14 + c} mon="DEC" />;
        const inv = c % 2 === 1;
        const paper = inv ? '#B5201F' : '#F4EDE0';
        const ink = inv ? '#F4EDE0' : '#B5201F';
        return (
          <span key={c} style={{ height: 80, padding: 4, borderRadius: 3, background: paper, boxShadow: '0 2px 4px rgba(30,0,0,.4)' }}>
            <span style={{ height: '100%', border: `1px solid ${ink}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, color: ink, fontFamily: FONT.serif, fontSize: 11, fontWeight: 700, lineHeight: '14px' }}>
              {inv ? <Bok size={34} bg={ink} color={paper} /> : <Sheep width={44} body={ink} face="#2A1A17" />}
              <span>1.{c + 1}</span>
            </span>
          </span>
        );
      })}
    </span>
  );
}

function ThemeCard({ theme, kind, on, onPick, name, desc }: { theme: Theme; kind: MailKind; on: boolean; onPick: () => void; name: string; desc: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onPick} style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', padding: on ? 9.5 : 10, border: on ? `2px solid ${U.accent}` : `1.5px solid ${U.ink}`, borderRadius: 10, background: U.field, color: U.ink, textAlign: 'left' }}>
      <span aria-hidden="true" className="theme-art" style={{ display: 'block', width: '100%', overflow: 'hidden', ...(theme === 'christmas' ? CALENDAR_BG.christmas : { background: '#8E1719' }) }}>
        <ThemeArt theme={theme} kind={kind} />
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 4px 2px' }}>
        <span aria-hidden="true" style={{ width: 20, height: 20, flexShrink: 0, borderRadius: '50%', border: on ? `6px solid ${U.accent}` : `1.5px solid ${U.ink}`, background: U.field }} />
        <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 16, lineHeight: '22px' }}>{name}</span>
          <span style={{ fontSize: 13, lineHeight: '18px', color: U.sub }}>{desc}</span>
        </span>
      </span>
    </button>
  );
}

type Made = { editId: string; viewId: string; keepUntil: string };

function Flow({ initialKind }: { initialKind: MailKind }) {
  const router = useRouter();
  const origin = useOrigin();
  // 단계는 주소의 step으로 정하고, 넘어갈 때마다 브라우저 기록에 쌓는다.
  // 그래야 폰에서 화면을 쓸어 뒤로 가면 만들기 화면을 떠나지 않고 앞 단계로 간다.
  // reached는 이 화면에서 실제로 가 본 단계다. 새로 고쳐서 고른 것이 사라졌으면 1단계부터 다시 한다.
  const params = useSearchParams();
  const pathname = usePathname();
  const [reached, setReached] = useState(1);
  const wanted = Number(params.get('step'));
  const step: 1 | 2 | 3 = (wanted === 2 || wanted === 3) && wanted <= reached ? wanted : 1;
  const stale = wanted > reached;
  useEffect(() => {
    if (!stale) return;
    const query = new URLSearchParams(window.location.search);
    query.delete('step');
    window.history.replaceState(null, '', `${pathname}?${query}`);
  }, [stale, pathname]);
  const [kind, setKind] = useState<MailKind>(initialKind);
  const [theme, setTheme] = useState<Theme>('christmas');
  const [zone, setZone] = useState(() => {
    const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return ZONES.some(([z]) => z === mine) ? mine : 'Asia/Seoul';
  });
  const [start, setStart] = useState(() => todayIn(zone));
  const [end, setEnd] = useState(() => addDays(todayIn(zone), 11));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [made, setMade] = useState<Made | null>(null);

  const today = todayIn(zone);
  const valid = isDateString(start) && isDateString(end);
  const days = valid ? dayCount(start, end) : 0;
  const period = !valid
    ? '시작일과 종료일을 정해 주세요.'
    : days < 1
      ? '종료일이 시작일보다 앞이에요.'
      : days > LIMITS.days
        ? `기간은 ${LIMITS.days}일까지 정할 수 있어요.`
        : diffDays(today, end) < 0
          ? '종료일은 오늘이거나 그 뒤여야 해요.'
          : diffDays(today, start) > 366
            ? '시작일은 1년 안으로 정해 주세요.'
            : '';

  const go = (next: 2 | 3) => {
    const query = new URLSearchParams(window.location.search);
    query.set('kind', kind);
    query.set('step', String(next));
    window.history.pushState(null, '', `${pathname}?${query}`);
    setReached((r) => Math.max(r, next));
    window.scrollTo(0, 0);
  };
  const back = () => window.history.back();

  // 엽서 쓰기 화면은 한 번 들어간 뒤로는 앞 단계로 돌아가도 그대로 둔다(가리기만 한다).
  // 테마를 다시 고르고 와도 쓰던 글과 사진이 남아 있다.
  const shell = (children: ReactNode, editor?: ReactNode) => (
    <>
      {children === null ? null : <PaperPage>{children}</PaperPage>}
      <div hidden={children !== null}>{editor}</div>
    </>
  );

  // 3단계의 링크 화면
  if (made) {
    const ui = UI[theme];
    if (kind === 'calendar') {
      return shell(
        <>
          <Topbar step={3} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <H1>링크가 나왔어요</H1>
            <p className="keep" style={{ margin: 0, fontSize: 14, lineHeight: '22px', color: U.sub }}><Lines>캘린더는 아직 비어 있어요. 지금 다 채우지 않아도 돼요. 수정용 링크로 다시 들어오면 언제든 이어서 채울 수 있어요.</Lines></p>
          </div>
          <LinkRow boxed label="수정용 링크" who="나만 보관" url={`${origin}/edit/${made.editId}`} main />
          <LinkRow boxed label="전달 링크" who="받는 사람에게" url={`${origin}/c/${made.viewId}`} />
          <LostWarning />
          <KeepNote until={made.keepUntil} />
          <div className="spacer" />
          <Link href={`/edit/${made.editId}`} style={primary()}>
            엽서 채우러 가기
          </Link>
        </>,
      );
    }
    return (
      <PaperPage ui={ui}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44, flexShrink: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 15 }}>
            <CheckIcon size={20} width={2.6} style={{ color: ui.accent }} />
            저장했어요
          </span>
          <span style={{ fontFamily: FONT.elite, fontSize: 13, letterSpacing: 1, color: ui.sub }}>3 / 3</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <H1 ui={ui}>엽서가 준비됐어요</H1>
          <p className="keep" style={{ margin: 0, fontSize: 14, lineHeight: '22px', color: ui.sub }}><Lines>전달 링크를 받는 사람에게 보내요. 링크 하나를 여러 사람에게 보내도 돼요. 받는 사람마다 자기 화면에서 봉투를 따로 열어요.</Lines></p>
        </div>
        <LinkRow ui={ui} boxed main label="전달 링크" who="받는 사람에게" url={`${origin}/c/${made.viewId}`} />
        <LinkRow ui={ui} boxed label="수정용 링크" who="나만 보관" url={`${origin}/edit/${made.editId}`} />
        <LostWarning ui={ui} />
        <KeepNote ui={ui} until={made.keepUntil} />
        <div className="spacer" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link href={`/c/${made.viewId}`} style={primary(ui)}>
            받는 사람 화면 보기
          </Link>
          <Link href={`/edit/${made.editId}`} style={secondary(ui)}>
            엽서 고치기
          </Link>
        </div>
      </PaperPage>
    );
  }

  // 엽서 한 장의 3단계: 써서 저장해야 링크가 나온다
  const ui = UI[theme];
  const editor = kind === 'single' && reached >= 3 ? (
    <CardEditor
      theme={theme}
      mode="single"
      editId={null}
      initial={null}
      defaultDate={today}
      saveLabel="저장하고 링크 받기"
      header={() => (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44, flexShrink: 0 }}>
          <button type="button" onClick={back} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, width: 80, height: 44, padding: 0, border: 'none', background: 'none', color: ui.ink, fontSize: 15 }}>
            <BackIcon />
            테마
          </button>
          <h1 style={{ margin: 0, fontSize: 16, lineHeight: '22px', fontWeight: 400 }}>엽서 쓰기</h1>
          <span style={{ width: 80, textAlign: 'right', fontFamily: FONT.elite, fontSize: 13, letterSpacing: 1, color: ui.sub }}>3 / 3</span>
        </div>
      )}
      preview={(draft) => <DraftCard theme={theme} draft={draft} date={draft.cardDate ?? today} />}
      onSave={async (input) => {
        const card = input as CardInput;
        const result = await createSingleAction(theme, card);
        if (result.ok) {
          saveMine({ ...result.value, kind: 'single', theme, title: card.title.trim() });
          setMade({ ...result.value, keepUntil: formatFull(addYears(today, 1)) });
        }
        return result;
      }}
    />
  ) : null;

  if (step === 1) {
    return shell(
      <>
        <Topbar step={1} onBack={() => router.push('/')} />
        <H1>무엇을 보낼까요?</H1>
        <div role="radiogroup" aria-label="형식" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Option on={kind === 'calendar'} onClick={() => setKind('calendar')} name="어드벤트 캘린더" desc="기간을 정하면 하루에 한 칸씩 열려요" />
          <Option on={kind === 'single'} onClick={() => setKind('single')} name="엽서 한 장" desc="받는 사람이 봉투를 누르면 바로 열려요" />
        </div>
        {kind === 'calendar' ? (
          <div className="period">
            <h2 style={{ margin: 0, fontSize: 17, lineHeight: '24px', fontWeight: 400 }}>기간</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                <label htmlFor="start" style={labelStyle()}>
                  시작일
                </label>
                <input id="start" type="date" value={start} onChange={(e) => setStart(e.target.value)} style={fieldStyle()} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                <label htmlFor="end" style={labelStyle()}>
                  종료일
                </label>
                <input id="end" type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} style={fieldStyle()} />
              </div>
            </div>
            <p role={period ? 'alert' : undefined} style={{ margin: 0, fontSize: 13, lineHeight: '20px', color: period ? U.accent : U.sub }}><Lines>{period || `${days}일 동안 하루에 한 칸씩 열려요. 최대 ${LIMITS.days}일까지 정할 수 있어요.`}</Lines></p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="tz" style={labelStyle()}>
                기준 시간대
              </label>
              <select id="tz" value={zone} onChange={(e) => setZone(e.target.value)} style={{ ...fieldStyle(), padding: '0 10px' }}>
                {ZONES.map(([z, name]) => (
                  <option key={z} value={z}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <p style={{ margin: 0, fontSize: 13, lineHeight: '20px', color: U.sub }}>이 시간대로 날짜가 바뀔 때 칸이 열려요.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 12, padding: 14, borderRadius: 10, background: U.chip }}>
            <PeopleIcon style={{ marginTop: 1 }} />
            <div className="keep" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ fontSize: 15, lineHeight: '22px' }}>여러 사람에게 보내도 돼요</div>
              <div style={{ fontSize: 13, lineHeight: '20px', color: U.sub }}><Lines>링크 하나를 여러 명에게 보내면 돼요. 받는 사람마다 자기 화면에서 봉투를 따로 열어요.</Lines></div>
            </div>
          </div>
        )}
        <div className="spacer" />
        <button type="button" disabled={kind === 'calendar' && !!period} onClick={() => go(2)} style={{ ...primary(), ...(kind === 'calendar' && period ? disabled : null) }}>
          다음
        </button>
      </>,
      editor,
    );
  }

  const createCalendar = async () => {
    setBusy(true);
    setError('');
    const result = await createCalendarAction({ theme, startDate: start, endDate: end, timezone: zone });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    saveMine({ ...result.value, kind: 'calendar', theme, startDate: start, endDate: end, filled: 0, total: days });
    setMade({ ...result.value, keepUntil: formatFull(addYears(end, 1)) });
  };

  if (step === 2) {
    const cal = kind === 'calendar';
    return shell(
      <>
        <Topbar step={2} onBack={back} />
        <H1>테마를 골라요</H1>
        <div role="radiogroup" aria-label="테마" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ThemeCard theme="christmas" kind={kind} on={theme === 'christmas'} onPick={() => setTheme('christmas')} name="크리스마스" desc={cal ? '우표 모양 칸, 눈 내리는 빨간 배경' : '빨간 봉투와 우표 모양 엽서'} />
          <ThemeCard theme="sheep-2027" kind={kind} on={theme === 'sheep-2027'} onPick={() => setTheme('sheep-2027')} name="2027 붉은 양" desc={cal ? '연하장 모양 칸, 정미년 새해 인사' : '연하장 봉투와 새해 엽서'} />
        </div>
        <p className="keep" style={{ margin: 0, fontSize: 13, lineHeight: '20px', color: U.sub }}>만든 뒤에는 {cal ? '테마와 기간을' : '테마를'} 바꿀 수 없어요.</p>
        {error && (
          <p role="alert" style={{ margin: 0, fontSize: 13, lineHeight: '20px', color: U.accent }}>
            {error}
          </p>
        )}
        <div className="spacer" />
        {cal ? (
          <button type="button" disabled={busy} onClick={createCalendar} style={{ ...primary(), ...(busy ? disabled : null) }}>
            {busy ? '만드는 중' : '링크 만들기'}
          </button>
        ) : (
          <button type="button" onClick={() => go(3)} style={primary()}>
            다음
          </button>
        )}
      </>,
      editor,
    );
  }

  return shell(null, editor);
}

export function CreateFlow() {
  const params = useSearchParams();
  const mounted = useMounted();
  // 날짜와 시간대는 이 브라우저의 것을 쓰므로 화면에 붙은 뒤에 그린다
  if (!mounted) return <PaperPage>{null}</PaperPage>;
  return <Flow initialKind={params.get('kind') === 'single' ? 'single' : 'calendar'} />;
}
