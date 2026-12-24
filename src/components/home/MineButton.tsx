'use client';

// 첫 화면 머리말 오른쪽의 "이 기기에서 만든 것 N"과, 누르면 뜨는 목록 창.
import Link from 'next/link';
import { useState } from 'react';
import { ChevronIcon, CloseIcon, EnvelopeIcon, GridIcon } from '@/components/ui/icons';
import { Dialog, DialogHead } from '@/components/ui/paper';
import { Lines } from '@/components/ui/shell';
import { rangeText } from '@/components/calendar/chrome';
import { formatMonthDay } from '@/lib/dates';
import { removeMine, useMine, type Mine } from '@/lib/mine';
import { THEME_LABEL, UI } from '@/themes/tokens';

const U = UI.christmas;
const TONE = { christmas: ['#2F6B4F', '#FBF3E1'], 'sheep-2027': ['#8E1719', '#E8C98A'] } as const;

function describe(m: Mine): { name: string; meta: string } {
  if (m.kind === 'calendar') {
    const range = m.startDate && m.endDate ? rangeText(m.startDate, m.endDate).replace('부터 ', ' ~ ').replace('까지', '') : '';
    const fill = m.total ? (m.filled === m.total ? `${m.total}칸 모두 채움` : `${m.total}칸 중 ${m.filled ?? 0}칸 채움`) : '';
    return { name: `${THEME_LABEL[m.theme]} 캘린더`, meta: [range, fill].filter(Boolean).join(' · ') };
  }
  return { name: m.title || '엽서 한 장', meta: `${THEME_LABEL[m.theme]} 엽서 한 장 · ${formatMonthDay(m.savedOn)}에 만듦` };
}

function Item({ m }: { m: Mine }) {
  const [asking, setAsking] = useState(false);
  const { name, meta } = describe(m);
  const [bg, fg] = TONE[m.theme] ?? TONE.christmas;
  const small = { height: 32, padding: 0, border: 'none', background: 'none', textDecoration: 'underline' } as const;
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', height: 64 }}>
        <Link href={`/edit/${m.editId}`} style={{ flexGrow: 1, minWidth: 0, height: 64, display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: U.ink }}>
          <span aria-hidden="true" style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 8, background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {m.kind === 'calendar' ? <GridIcon /> : <EnvelopeIcon />}
          </span>
          <span style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 15, lineHeight: '21px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
            <span style={{ fontSize: 12, lineHeight: '17px', color: U.sub, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{meta}</span>
          </span>
        </Link>
        {/* x는 줄의 오른쪽 끝에 맞춘다. 음수 여백으로 밀어내면 목록에 가로 스크롤이 생긴다 */}
        <button type="button" onClick={() => setAsking(!asking)} aria-label={`${name}, 목록에서 빼기`} aria-expanded={asking} style={{ width: 44, height: 44, flexShrink: 0, padding: 0, border: 'none', background: 'none', color: asking ? U.accent : U.sub, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
          <CloseIcon size={16} />
        </button>
      </div>
      {asking && (
        <div style={{ margin: '-2px 0 8px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 16 }}>
          <p className="keep" style={{ margin: 0, fontSize: 12, lineHeight: '18px', color: U.accent }}>수정용 링크를 따로 적어 두지 않았다면 다시 고칠 수 없어요.</p>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 16, fontSize: 13, lineHeight: '18px' }}>
            <button type="button" onClick={() => removeMine(m.editId)} style={{ ...small, color: U.accent }}>
              확인
            </button>
            <button type="button" onClick={() => setAsking(false)} style={{ ...small, color: U.sub }}>
              취소
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function MineButton() {
  const mine = useMine();
  const [open, setOpen] = useState(false);
  if (mine.length === 0) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 2, height: 44, padding: 0, border: 'none', background: 'none', fontSize: 13, lineHeight: '18px', color: U.sub }}>
        이 기기에서 만든 것 {mine.length}
        <ChevronIcon size={14} />
      </button>
      {open && (
        <Dialog label="이 기기에서 만든 것" onClose={() => setOpen(false)} width={480} gap={10}>
          <DialogHead title="이 기기에서 만든 것" onClose={() => setOpen(false)} />
          <p style={{ margin: '-6px 0 0', fontSize: 14, lineHeight: '22px', color: U.sub }}><Lines>누르면 이어서 고칠 수 있어요. 이 브라우저에만 저장돼요.</Lines></p>
          <div style={{ minHeight: 0, overflowX: 'hidden', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            {mine.map((m, i) => (
              <div key={m.editId}>
                {i > 0 && <div style={{ height: 1, background: U.line }} />}
                <Item m={m} />
              </div>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}
