'use client';

// 엽서 쓰기 화면. 캘린더의 한 칸(day), 일회성 엽서(single), 마지막 선물(gift)이 함께 쓴다.
// 넓은 화면에서는 오른쪽에 받는 사람 폰에서 보이는 모습을 같이 보여 준다.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Fit, PreviewOverlay } from '@/components/editor/Preview';
import { SongSheet } from '@/components/editor/SongSheet';
import { BackIcon, CloseIcon, PlusIcon } from '@/components/ui/icons';
import { Dialog } from '@/components/ui/paper';
import { Lines, PaperPage, disabled, fieldStyle, labelStyle, primary, secondary } from '@/components/ui/shell';
import { CANNOT_OPEN, prepare, uploadDrafts, type DraftPhoto } from '@/lib/photos';
import { LIMITS, clampChars, countChars } from '@/lib/text';
import { CARD_BG, FONT, UI } from '@/themes/tokens';
import type { CardContent, CardInput, DateString, GiftContent, GiftInput, Result, Song, Theme } from '@/types/mail';

export type EditorMode = 'day' | 'single' | 'gift';

/** iOS의 브라우저인지. -webkit-touch-callout은 iOS의 WebKit만 안다 */
const IOS = typeof CSS !== 'undefined' && CSS.supports('-webkit-touch-callout', 'none');
const ASK_BUTTON = { display: 'flex', alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: 24, fontSize: 15 } as const;

export type Draft = { title: string; letter: string; photos: DraftPhoto[]; song: Song | null; cardDate: DateString | null };

type Props = {
  theme: Theme;
  mode: EditorMode;
  /** 사진 올리기 주소를 받을 때 쓴다. 일회성 엽서를 처음 쓸 때는 아직 없다 */
  editId: string | null;
  initial: CardContent | GiftContent | null;
  /** single을 처음 쓸 때 엽서에 적을 날짜의 기본값(오늘) */
  defaultDate?: DateString;
  /** 화면 위쪽. 뒤로 가기와 제목은 쓰는 쪽에서 정한다 */
  header: (leave: (go: () => void) => void) => ReactNode;
  /** 미리 보기에 적을 머리말과 소인을 만든다. 날짜는 single에서만 바뀐다 */
  preview: (draft: Draft) => ReactNode;
  saveLabel?: string;
  onSave: (input: CardInput | GiftInput) => Promise<Result<unknown>>;
  /** 저장한 뒤에 부른다 */
  onSaved?: () => void;
};

const fromInitial = (initial: Props['initial'], defaultDate?: DateString): Draft => ({
  title: initial && 'title' in initial ? initial.title : '',
  letter: initial?.letter ?? '',
  photos: (initial?.photos ?? []).map((p) => ({ id: p.key, key: p.key, url: p.url, width: p.width, height: p.height })),
  song: initial && 'song' in initial ? initial.song : null,
  cardDate: initial && 'cardDate' in initial && initial.cardDate ? initial.cardDate : (defaultDate ?? null),
});

export function CardEditor({ theme, mode, editId, initial, defaultDate, header, preview, saveLabel = '저장', onSave, onSaved }: Props) {
  const ui = UI[theme];
  const gift = mode === 'gift';
  const single = mode === 'single';
  const [draft, setDraft] = useState<Draft>(() => fromInitial(initial, defaultDate));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [picking, setPicking] = useState(false);
  const [viewing, setViewing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const letterMax = single || gift ? LIMITS.longLetter : LIMITS.dayLetter;

  const change = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    setSaved(false);
    setError('');
  };

  // 저장하지 않은 내용이 있으면 창을 닫거나 새로 고칠 때 한 번 묻는다.
  // iOS에서는 걸지 않는다. iOS Safari는 이 물음을 보여 주지 못한다.
  useEffect(() => {
    if (!dirty || IOS) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // 미리 보기를 열 때 기록을 하나 쌓아서, 폰의 뒤로 가기로도 쓰던 화면으로 돌아오게 한다.
  // 쌓지 않으면 뒤로 가기가 쓰기 화면 자체를 떠나 버린다.
  const previewPushed = useRef(false);
  const openPreview = () => {
    window.history.pushState(null, '', window.location.href);
    previewPushed.current = true;
    setViewing(true);
  };
  const closePreview = () => {
    if (previewPushed.current) window.history.back();
    else setViewing(false);
  };
  useEffect(() => {
    const onPop = () => {
      previewPushed.current = false;
      setViewing(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // 저장하지 않고 나가려 하면 화면 안의 창으로 묻는다. 브라우저의 confirm은 쓰지 않는다.
  // iOS Safari에서는 뒤로 가기를 한 번 하고 나면 confirm 창이 뜨지 않아서 단추가 눌리지 않는 것처럼 보인다.
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const leave = (go: () => void) => {
    if (dirty) setLeaving(() => go);
    else go();
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const room = LIMITS.photos - draft.photos.length;
    const picked = Array.from(files).slice(0, room);
    setBusy(true);
    setError('');
    const made: DraftPhoto[] = [];
    let failed = false;
    for (const file of picked) {
      try {
        made.push(await prepare(file));
      } catch {
        failed = true;
      }
    }
    setBusy(false);
    if (made.length) change({ photos: [...draft.photos, ...made] });
    if (failed) setError(CANNOT_OPEN);
    if (fileRef.current) fileRef.current.value = '';
  };

  const complete = gift || (draft.title.trim() !== '' && draft.letter.trim() !== '' && draft.photos.length > 0 && !!draft.song && (!single || !!draft.cardDate));
  const canSave = complete && !busy && (dirty || !initial);

  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    setError('');
    const uploaded = await uploadDrafts(editId, draft.photos);
    if (!uploaded.ok) {
      setBusy(false);
      setError(uploaded.error);
      return;
    }
    // 올라간 사진은 다시 올리지 않게 표시해 둔다
    const photos = draft.photos.map((p, i) => ({ ...p, key: uploaded.value[i]?.key ?? p.key }));
    setDraft((d) => ({ ...d, photos }));
    const input: CardInput | GiftInput = gift ? { letter: draft.letter, photos: uploaded.value } : { title: draft.title, letter: draft.letter, photos: uploaded.value, song: draft.song, cardDate: single ? draft.cardDate : null };
    const result = await onSave(input);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDirty(false);
    setSaved(true);
    onSaved?.();
  };

  const counter = (text: string, max: number) => (
    <span style={{ flexShrink: 0, fontFamily: FONT.elite, fontSize: 12, lineHeight: '18px', color: ui.sub }}>
      {countChars(text)} / {max}
    </span>
  );
  const row = { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 } as const;
  const col = { display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 } as const;

  const titleField = (
    <div style={col}>
      <div style={row}>
        <label htmlFor={`${id}-title`} style={labelStyle(ui)}>
          제목
        </label>
        {counter(draft.title, LIMITS.title)}
      </div>
      <input id={`${id}-title`} type="text" placeholder="엽서 제목" value={draft.title} onChange={(e) => change({ title: clampChars(e.target.value.replace(/\n/g, ' '), LIMITS.title) })} style={fieldStyle(ui)} />
    </div>
  );

  return (
    <PaperPage ui={ui} wide>
      {header(leave)}
      <div className="editor-main">
        <div className="editor-form">
          <div className="editor-fields">
            {gift ? (
              <div className="keep" style={{ flexShrink: 0, padding: '10px 14px', borderRadius: 8, background: ui.note, fontSize: 14, lineHeight: '22px' }}><Lines>비워 두면 받는 사람에게 마지막 선물이 보이지 않아요. 나중에 채워도 바로 반영돼요.</Lines></div>
            ) : single ? (
              <div className="pair">
                {titleField}
                <div style={col}>
                  <label htmlFor={`${id}-date`} style={labelStyle(ui)}>
                    엽서에 적을 날짜
                  </label>
                  <input id={`${id}-date`} type="date" value={draft.cardDate ?? ''} min="1900-01-01" max="2100-12-31" onChange={(e) => change({ cardDate: e.target.value || null })} style={fieldStyle(ui)} />
                </div>
              </div>
            ) : (
              titleField
            )}

            <div style={col}>
              <div style={labelStyle(ui)}>{gift ? '사진 (3장까지)' : '사진 (1~3장)'}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
                {draft.photos.map((p, i) => (
                  <div key={p.id} className="photo-tile" style={{ position: 'relative', background: ui.slot }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- 방금 고른 사진이거나 저장소의 사진이다 */}
                    <img src={p.url} alt={`사진 ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button type="button" onClick={() => change({ photos: draft.photos.filter((x) => x.id !== p.id) })} aria-label={`사진 ${i + 1} 빼기`} style={{ position: 'absolute', top: -10, right: -10, width: 44, height: 44, padding: 0, border: 'none', background: 'none', color: ui.paper, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ width: 24, height: 24, borderRadius: '50%', background: ui.ink, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <CloseIcon size={14} width={2.4} />
                      </span>
                    </button>
                  </div>
                ))}
                {draft.photos.length < LIMITS.photos && (
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="사진 추가" className="photo-tile" style={{ padding: 0, border: `1.5px dashed ${ui.ink}`, borderRadius: 2, background: 'none', color: ui.ink, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <PlusIcon />
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => addPhotos(e.target.files)} />
              {gift && <p style={{ margin: 0, fontSize: 13, lineHeight: '20px', color: ui.sub }}>기프티콘이나 표는 사진으로 넣어요.</p>}
            </div>

            <div style={{ ...col, flexGrow: 1, minHeight: 0 }}>
              <div style={row}>
                <label htmlFor={`${id}-letter`} style={labelStyle(ui)}>
                  편지
                </label>
                {counter(draft.letter, letterMax)}
              </div>
              <textarea id={`${id}-letter`} placeholder="편지를 써요" value={draft.letter} onChange={(e) => change({ letter: clampChars(e.target.value, letterMax) })} className="letter-box" style={{ flexGrow: 1, padding: '12px 14px', border: `1.5px solid ${ui.ink}`, borderRadius: 8, background: ui.field, color: ui.ink, fontSize: 16, lineHeight: '24px', resize: 'none' }} />
              {gift && <p className="keep" style={{ margin: 0, fontSize: 13, lineHeight: '20px', color: ui.sub }}><Lines>링크는 편지에 주소 그대로 적어요. 받는 사람 화면에서 누를 수 있는 링크가 돼요.</Lines></p>}
            </div>

            {!gift && (
              <div style={col}>
                <div style={labelStyle(ui)}>노래</div>
                {draft.song ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 64, padding: '0 8px', border: `1.5px solid ${ui.ink}`, borderRadius: 8, background: ui.field }}>
                    <div aria-hidden="true" style={{ width: 48, height: 48, flexShrink: 0, borderRadius: '50%', background: ui.lp[0], display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ width: 16, height: 16, borderRadius: '50%', background: ui.lp[1] }} />
                    </div>
                    <div style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 15, lineHeight: '20px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{draft.song.title}</span>
                      <span style={{ fontSize: 13, lineHeight: '18px', color: ui.sub, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{draft.song.artist}</span>
                    </div>
                    <button type="button" onClick={() => setPicking(true)} style={{ height: 44, flexShrink: 0, padding: '0 12px', border: 'none', background: 'none', color: ui.accent, fontSize: 15 }}>
                      바꾸기
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setPicking(true)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 64, padding: 0, border: `1.5px dashed ${ui.ink}`, borderRadius: 8, background: 'none', color: ui.ink, fontSize: 15 }}>
                    <PlusIcon size={18} width={2.4} />
                    노래 고르기
                  </button>
                )}
              </div>
            )}
          </div>

          <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p role="status" className="keep" style={{ margin: 0, minHeight: 20, textAlign: 'center', fontSize: 13, lineHeight: '20px', color: error ? ui.accent : ui.sub }}>
              {error || (busy ? '잠시만요.' : saved ? '저장했어요.' : !complete ? `${single ? '제목, 날짜' : '제목'}, 사진, 편지, 노래를 모두 넣으면 저장할 수 있어요.` : '')}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              <button type="button" onClick={openPreview} style={secondary(ui)}>
                미리 보기
              </button>
              <button type="button" onClick={save} disabled={!canSave} style={{ ...primary(ui), ...(canSave ? null : disabled) }}>
                {busy ? '저장하는 중' : saveLabel}
              </button>
            </div>
          </div>
        </div>

        <div className="editor-preview">
          <div style={labelStyle(ui)}>받는 사람 폰에서 보이는 모습</div>
          <div aria-hidden="true" style={{ flexGrow: 1, minHeight: 0, padding: 16, borderRadius: 12, ...CARD_BG[theme], display: 'flex', overflow: 'hidden', pointerEvents: 'none' }}>
            <Fit>{preview(draft)}</Fit>
          </div>
        </div>
      </div>

      {picking && (
        <SongSheet
          ui={ui}
          current={draft.song}
          onClose={() => setPicking(false)}
          onPick={(song) => {
            change({ song });
            setPicking(false);
          }}
        />
      )}
      {viewing && (
        <PreviewOverlay theme={theme} onClose={closePreview}>
          {preview(draft)}
        </PreviewOverlay>
      )}
      {leaving && (
        <Dialog ui={ui} label="저장하지 않고 나가기" alert onClose={() => setLeaving(null)}>
          <h2 style={{ margin: '6px 0 0', ...ui.heading, color: ui.accent }}>저장하지 않고 나갈까요?</h2>
          <p style={{ margin: '-4px 0 0', fontSize: 14, lineHeight: '22px' }}><Lines>지금 나가면 쓰던 내용이 사라져요.</Lines></p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginTop: 4 }}>
            <button type="button" onClick={() => setLeaving(null)} style={{ ...ASK_BUTTON, border: `1.5px solid ${ui.ink}`, background: 'none', color: ui.ink }}>
              계속 쓰기
            </button>
            <button
              type="button"
              onClick={() => {
                const go = leaving;
                setLeaving(null);
                go();
              }}
              style={{ ...ASK_BUTTON, border: 'none', background: ui.ink, color: ui.paper }}
            >
              나가기
            </button>
          </div>
        </Dialog>
      )}
    </PaperPage>
  );
}

/** 쓰기 화면 위쪽의 뒤로 가기 줄 */
export function EditorHeader({ back, onBack, title, right }: { back: string; onBack: () => void; title: string; right?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44, flexShrink: 0 }}>
      <button type="button" onClick={onBack} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, width: 80, height: 44, padding: 0, border: 'none', background: 'none', color: 'inherit', fontSize: 15 }}>
        <BackIcon />
        {back}
      </button>
      <h1 style={{ margin: 0, fontSize: 16, lineHeight: '22px', fontWeight: 400 }}>{title}</h1>
      <span style={{ width: 80, display: 'flex', justifyContent: 'flex-end' }}>{right}</span>
    </div>
  );
}
