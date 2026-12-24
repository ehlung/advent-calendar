'use client';

// 노래 고르기 창. 찾아서 고르고, 고르기 전에 30초를 들어 볼 수 있다.
import { useEffect, useRef, useState } from 'react';
import { CheckIcon, PauseIcon, PlayIcon, SearchIcon } from '@/components/ui/icons';
import { Dialog, DialogHead } from '@/components/ui/paper';
import { Lines, fieldStyle, primary, disabled } from '@/components/ui/shell';
import { searchSongs } from '@/lib/songs';
import type { Ui } from '@/themes/tokens';
import type { Song } from '@/types/mail';

/** 입력이 이만큼 멈추면 찾는다. 글자마다 부르면 Apple의 호출 제한에 걸린다 */
const WAIT_MS = 600;

export function SongSheet({ ui, current, onPick, onClose }: { ui: Ui; current: Song | null; onPick: (song: Song) => void; onClose: () => void }) {
  const [term, setTerm] = useState('');
  const [songs, setSongs] = useState<Song[]>(current ? [current] : []);
  const [picked, setPicked] = useState<Song | null>(current);
  const [state, setState] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle');
  const [playing, setPlaying] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const asked = useRef('');
  const abort = useRef<AbortController | null>(null);
  const field = useRef<HTMLInputElement>(null);

  const search = (value: string) => {
    const query = value.trim();
    if (!query || query === asked.current) return;
    asked.current = query;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setState('loading');
    searchSongs(query, controller.signal)
      .then((found) => {
        setSongs(found);
        setState(found.length ? 'idle' : 'empty');
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        asked.current = '';
        setState('error');
      });
  };

  // 입력이 멈춘 뒤에 한 번만 찾는다
  useEffect(() => {
    if (!term.trim()) return;
    const timer = setTimeout(() => search(term), WAIT_MS);
    return () => clearTimeout(timer);
  }, [term]);

  useEffect(
    () => () => {
      abort.current?.abort();
      audio.current?.pause();
    },
    [],
  );

  const toggle = (song: Song) => {
    if (playing === song.trackId) {
      audio.current?.pause();
      setPlaying(null);
      return;
    }
    audio.current?.pause();
    const next = new Audio(song.previewUrl);
    audio.current = next;
    next.onended = () => setPlaying(null);
    next.play().then(
      () => setPlaying(song.trackId),
      () => setPlaying(null),
    );
  };

  return (
    <Dialog ui={ui} label="노래 고르기" onClose={onClose} width={480} gap={12} tall>
      <DialogHead ui={ui} title="노래 고르기" onClose={onClose} />
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(term);
          // 자판의 검색을 누르면 자판을 내려서 찾은 노래가 다 보이게 한다
          field.current?.blur();
        }}
        style={{ position: 'relative', flexShrink: 0 }}
      >
        <SearchIcon style={{ position: 'absolute', left: 14, top: 14 }} />
        <input ref={field} type="search" autoFocus enterKeyHint="search" aria-label="노래 제목이나 가수 이름으로 찾기" placeholder="노래 제목이나 가수 이름" value={term} onChange={(e) => setTerm(e.target.value)} style={{ ...fieldStyle(ui), padding: '0 14px 0 42px' }} />
      </form>
      <div role="radiogroup" aria-label="찾은 노래" aria-busy={state === 'loading'} onTouchMove={() => field.current?.blur()} style={{ flexGrow: 1, minHeight: 72, overflowX: 'hidden', overflowY: 'auto', overscrollBehavior: 'contain', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {songs.map((song) => {
          const on = picked?.trackId === song.trackId;
          const sounding = playing === song.trackId;
          return (
            <div key={song.trackId} style={{ display: 'flex', alignItems: 'center', gap: 4, height: 64, flexShrink: 0, padding: `0 ${on ? 7.5 : 8}px`, border: on ? `2px solid ${ui.accent}` : `1.5px solid ${ui.line}`, borderRadius: 8, background: ui.field }}>
              <button type="button" role="radio" aria-checked={on} onClick={() => setPicked(song)} style={{ flexGrow: 1, minWidth: 0, height: '100%', padding: 0, border: 'none', background: 'none', color: ui.ink, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' }}>
                <span aria-hidden="true" style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 4, background: on ? ui.accent : ui.slot, color: ui.paper, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{on && <CheckIcon />}</span>
                <span style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 15, lineHeight: '20px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.title}</span>
                  <span style={{ fontSize: 13, lineHeight: '18px', color: ui.sub, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.artist}</span>
                </span>
              </button>
              <button type="button" onClick={() => toggle(song)} aria-label={`${song.title} ${sounding ? '미리듣기 멈추기' : '미리듣기'}`} style={{ width: 44, height: 44, flexShrink: 0, padding: 0, border: 'none', background: 'none', color: ui.ink, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ width: 36, height: 36, borderRadius: '50%', border: `1.5px solid ${sounding ? ui.accent : ui.ink}`, background: sounding ? ui.accent : 'none', color: sounding ? ui.paper : ui.ink, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{sounding ? <PauseIcon size={16} /> : <PlayIcon size={16} />}</span>
              </button>
            </div>
          );
        })}
        {songs.length === 0 && state !== 'error' && (
          <p style={{ margin: 0, padding: '22px 0', textAlign: 'center', fontSize: 14, lineHeight: '22px', color: ui.sub }}><Lines>{state === 'loading' ? '찾는 중이에요.' : state === 'empty' ? '찾은 노래가 없어요. 다른 말로 찾아보세요.' : '제목이나 가수 이름을 적으면 찾아 드려요. 한글로 찾아도 제목은 영어로 나올 수 있어요.'}</Lines></p>
        )}
        {state === 'error' && <p role="alert" style={{ margin: 0, padding: '22px 0', textAlign: 'center', fontSize: 14, lineHeight: '22px', color: ui.accent }}><Lines>노래를 찾지 못했어요. 조금 뒤에 다시 찾아 주세요.</Lines></p>}
      </div>
      <p style={{ margin: 0, flexShrink: 0, fontSize: 13, lineHeight: '20px', color: ui.sub }}><Lines>고른 노래는 30초 미리듣기로 재생돼요. 들리는 구간은 정해져 있어서 바꿀 수 없어요.</Lines></p>
      <button type="button" disabled={!picked} onClick={() => picked && onPick(picked)} style={{ ...primary(ui), ...(picked ? null : disabled) }}>
        이 노래로
      </button>
    </Dialog>
  );
}
