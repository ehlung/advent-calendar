// 만드는 사람 화면의 바탕과 단추 모양. 서버에서 그리는 화면도 쓰므로 여기에는 상태가 없다.
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { FONT, UI, type Ui } from '@/themes/tokens';

const BASE = UI.christmas;

/** 위에 줄무늬 띠가 있는 종이 바탕. 안쪽 배치는 globals.css의 paper-body가 정한다 */
export function PaperPage({ ui = BASE, wide, home, children }: { ui?: Ui; wide?: boolean; home?: boolean; children: ReactNode }) {
  return (
    <div data-tint={ui.paper} style={{ position: 'relative', minHeight: 'var(--app-h, 100svh)', display: 'flex', flexDirection: 'column', background: ui.paper, fontFamily: FONT.dodum, fontSize: 15, lineHeight: '22px', color: ui.ink }}>
      <div style={{ height: 8, flexShrink: 0, background: ui.strip }} />
      <div className={`paper-body${wide ? ' wide' : ''}${home ? ' home' : ''}`}>{children}</div>
    </div>
  );
}

const button: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center', height: 52, flexShrink: 0, borderRadius: 26, fontSize: 16, textDecoration: 'none', width: '100%' };
export const primary = (ui: Ui = BASE): CSSProperties => ({ ...button, border: 'none', background: ui.accent, color: ui.paper });
export const secondary = (ui: Ui = BASE): CSSProperties => ({ ...button, border: `1.5px solid ${ui.ink}`, background: 'none', color: ui.ink });
export const disabled: CSSProperties = { opacity: 0.4 };

// iOS Safari는 글자가 16px보다 작은 입력 칸에 들어가면 화면을 확대한다. 입력 칸 글자는 16px 아래로 내리지 않는다
export const fieldStyle = (ui: Ui = BASE): CSSProperties => ({ height: 48, width: '100%', padding: '0 14px', border: `1.5px solid ${ui.ink}`, borderRadius: 8, background: ui.field, color: ui.ink, fontSize: 16 });
export const labelStyle = (ui: Ui = BASE): CSSProperties => ({ fontSize: 13, lineHeight: '18px', color: ui.sub });

/**
 * 안내 문구를 문장 단위로 묶는다. 한 줄에 다 들어가지 않으면 문장 사이에서 먼저 줄이 바뀌고,
 * 한 문장이 한 줄보다 길면 그 안에서 줄 길이를 맞춘다. 기준은 docs/03-디자인.md의 "줄 바꿈"에 있다.
 */
export function Lines({ children }: { children: string }) {
  const parts = children.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [children];
  return (
    <>
      {parts.map((part, i) => (
        // 문장 사이의 빈칸은 덩어리 밖에 둔다. 안에 두면 줄 끝의 빈칸으로 보고 지워진다
        <Fragment key={i}>
          {i > 0 ? ' ' : null}
          <span className="line">{part.trim()}</span>
        </Fragment>
      ))}
    </>
  );
}

export function H1({ children, ui = BASE }: { children: ReactNode; ui?: Ui }) {
  return <h1 style={{ margin: 0, ...ui.heading, fontSize: 28, lineHeight: '36px', color: ui.accent }}>{children}</h1>;
}
