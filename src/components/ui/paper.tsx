'use client';

// 만드는 사람 화면이 함께 쓰는 틀: 종이 바탕, 단추, 진행 표시, 링크 상자, 창.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { BackIcon, CheckIcon, ClockIcon, CloseIcon, WarnIcon } from '@/components/ui/icons';
import { Lines } from '@/components/ui/shell';
import { useScrollLock } from '@/lib/useScrollLock';
import { FONT, UI, type Ui } from '@/themes/tokens';


const BASE = UI.christmas;

/** 만들기 흐름의 위쪽: 이전 단추, "2 / 3", 세 칸짜리 막대 */
export function Topbar({ step, onBack, label = '이전', left }: { step: 1 | 2 | 3; onBack?: () => void; label?: string; left?: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44 }}>
        {onBack ? (
          <button type="button" onClick={onBack} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 44, padding: 0, border: 'none', background: 'none', color: BASE.ink, fontSize: 15 }}>
            <BackIcon />
            {label}
          </button>
        ) : (
          (left ?? <span />)
        )}
        <div style={{ fontFamily: FONT.elite, fontSize: 13, letterSpacing: 1, color: '#8E2A22' }}>{step} / 3</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ height: 4, borderRadius: 2, background: i <= step ? BASE.accent : BASE.line }} />
        ))}
      </div>
    </div>
  );
}

const noop = () => () => {};
/** 이 사이트의 주소. 서버에서 그릴 때는 빈 문자열이다 */
export function useOrigin(): string {
  return useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => '',
  );
}

export function CopyButton({ text, ui = BASE, outline }: { text: string; ui?: Ui; outline?: boolean }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(timer);
  }, [done]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
    } catch {
      window.prompt('아래 주소를 복사해 주세요.', text);
    }
  };
  return (
    <button type="button" onClick={copy} style={{ height: 44, minWidth: 62, flexShrink: 0, padding: '0 16px', border: outline ? `1.5px solid ${ui.ink}` : 'none', borderRadius: 22, background: outline ? 'none' : ui.ink, color: outline ? ui.ink : ui.paper, fontSize: 14 }}>
      <span aria-live="polite">{done ? '복사됨' : '복사'}</span>
    </button>
  );
}

/** 링크 하나: 이름, 누구에게 쓰는지, 주소, 복사 단추. boxed면 테두리 상자에 담는다 */
export function LinkRow({ ui = BASE, label, who, url, boxed, main, small }: { ui?: Ui; label: string; who: string; url: string; boxed?: boolean; main?: boolean; small?: boolean }) {
  const body = (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: small ? 14 : 16, lineHeight: '22px' }}>{label}</span>
        <span style={{ fontSize: 13, lineHeight: '18px', color: ui.sub }}>{who}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ flexGrow: 1, minWidth: 0, height: 44, padding: '0 12px', borderRadius: 6, background: ui.chip, display: 'flex', alignItems: 'center' }}>
          <span style={{ minWidth: 0, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', wordBreak: 'normal' }}>{url}</span>
        </div>
        <CopyButton text={url} ui={ui} outline={boxed ? !main : small} />
      </div>
    </>
  );
  if (!boxed) return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{body}</div>;
  return <div style={{ padding: 14, border: main ? `2px solid ${ui.accent}` : `1.5px solid ${ui.ink}`, borderRadius: 10, background: ui.field, display: 'flex', flexDirection: 'column', gap: 10 }}>{body}</div>;
}

/** 수정용 링크를 잃어버리면 안 된다는 경고 */
export function LostWarning({ ui = BASE }: { ui?: Ui }) {
  return (
    <div className="keep" style={{ padding: '12px 14px', borderRadius: 8, background: ui.note, display: 'flex', gap: 10, fontSize: 14, lineHeight: '22px' }}>
      <WarnIcon style={{ marginTop: 1 }} />
      <span>
        <Lines>수정용 링크를 잃어버리면 다시 고칠 수 없어요. 나만 보는 곳에 저장해 두세요.</Lines>
      </span>
    </div>
  );
}

/** 링크 화면의 안내 두 줄: 이 브라우저에 저장했다는 것과 보관 기한 */
export function KeepNote({ ui = BASE, until }: { ui?: Ui; until: string }) {
  return (
    <div className="keep" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, lineHeight: '20px', color: ui.sub }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <CheckIcon size={16} width={2} style={{ marginTop: 2 }} />
        <span>
          <Lines>{'이 브라우저에도 저장해 뒀어요. 첫 화면의 "이 기기에서 만든 것"에서 다시 열 수 있어요.'}</Lines>
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <ClockIcon style={{ marginTop: 2 }} />
        <span>{until}까지 보관하고, 그 뒤에는 지워요.</span>
      </div>
    </div>
  );
}

/**
 * 폰에서는 아래 시트, 넓은 화면에서는 가운데 창. 바깥을 누르거나 Esc를 누르면 닫힌다.
 * tall은 안에서 내용이 바뀌거나 글을 입력하는 창에 쓴다. 높이를 고정해서 내용이 오갈 때 창이 움직이지 않고,
 * 입력 칸이 화면 위쪽에 있어서 자판이 떠도 가려지지 않는다. 가려지면 iOS가 화면 전체를 밀어 올린다.
 */
export function Dialog({ ui = BASE, label, onClose, alert, width, gap = 14, tall, children }: { ui?: Ui; label: string; onClose: () => void; alert?: boolean; width?: number; gap?: number; tall?: boolean; children: ReactNode }) {
  useScrollLock();
  const root = useRef<HTMLDivElement>(null);
  // 창이 떠 있는 동안 손가락으로 끌어도 뒤 화면이 따라 움직이지 않게 한다.
  // iOS는 자판이 떠 있으면 body의 스크롤을 잠가도 보이는 화면을 끌어 옮길 수 있다.
  // 창 안의 스크롤되는 목록은 그대로 두고, 목록이 끝에 닿은 뒤 더 끄는 것만 막는다.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let startY = 0;
    const scroller = (target: EventTarget | null): HTMLElement | null => {
      for (let at = target instanceof HTMLElement ? target : null; at && at !== el; at = at.parentElement) {
        if (at.scrollHeight <= at.clientHeight + 1) continue;
        const flow = getComputedStyle(at).overflowY;
        if (flow === 'auto' || flow === 'scroll') return at;
      }
      return null;
    };
    const onStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (!e.cancelable || e.touches.length !== 1) return;
      const box = scroller(e.target);
      const dy = e.touches[0].clientY - startY;
      const atTop = !box || box.scrollTop <= 0;
      const atEnd = !box || box.scrollTop + box.clientHeight >= box.scrollHeight - 1;
      if (!box || (dy > 0 && atTop) || (dy < 0 && atEnd)) e.preventDefault();
    };
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div ref={root} style={{ position: 'fixed', inset: 0, zIndex: 40, fontFamily: FONT.dodum, fontSize: 15, lineHeight: '22px', color: ui.ink }}>
      <button type="button" onClick={onClose} aria-label="창 닫기" tabIndex={-1} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', padding: 0, border: 'none', background: 'rgba(40,10,8,.6)' }} />
      <div className={tall ? 'dialog dialog-tall' : 'dialog'} role={alert ? 'alertdialog' : 'dialog'} aria-modal="true" aria-label={label} style={{ background: ui.paper, gap, ['--dialog-w' as string]: width ? `${width}px` : undefined }}>
        <div className="dialog-grip" aria-hidden="true" style={{ background: ui.line }} />
        {children}
      </div>
    </div>
  );
}

export function DialogHead({ ui = BASE, title, onClose }: { ui?: Ui; title: string; onClose: () => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44, flexShrink: 0 }}>
      <h2 style={{ margin: 0, ...ui.heading, color: ui.accent }}>{title}</h2>
      <button type="button" onClick={onClose} aria-label="닫기" style={{ width: 44, height: 44, marginRight: -12, padding: 0, border: 'none', background: 'none', color: ui.ink, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CloseIcon />
      </button>
    </div>
  );
}
