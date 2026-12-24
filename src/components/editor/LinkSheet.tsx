'use client';

// 전달 링크 창. 전달 링크와 수정용 링크를 복사하고, 맨 아래에서 지울 수 있다.
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteMailAction } from '@/app/actions';
import { Dialog, DialogHead, LinkRow, useOrigin } from '@/components/ui/paper';
import { Lines } from '@/components/ui/shell';
import { formatFull } from '@/lib/dates';
import { removeMine } from '@/lib/mine';
import type { Ui } from '@/themes/tokens';
import type { DateString, MailKind } from '@/types/mail';

type Props = { ui: Ui; kind: MailKind; editId: string; viewId: string; keepUntil: DateString; onClose: () => void; /** 캘린더에서 아직 비어 있는 칸 수 */ emptyCount?: number };

export function LinkSheet({ ui, kind, editId, viewId, keepUntil, emptyCount = 0, onClose }: Props) {
  const origin = useOrigin();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const what = kind === 'single' ? '엽서' : '캘린더';

  const remove = async () => {
    setBusy(true);
    setError('');
    const result = await deleteMailAction(editId);
    if (!result.ok) {
      setBusy(false);
      setError(result.error);
      return;
    }
    removeMine(editId);
    router.replace('/');
  };

  if (asking) {
    const btn = { display: 'flex', alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: 24, fontSize: 15 } as const;
    return (
      <Dialog ui={ui} label={`${what} 지우기`} alert onClose={() => !busy && setAsking(false)}>
        <h2 style={{ margin: '6px 0 0', ...ui.heading, color: ui.accent }}>{what}를 지울까요?</h2>
        <p style={{ margin: '-4px 0 0', fontSize: 14, lineHeight: '22px' }}><Lines>지우면 전달 링크가 바로 닫혀요. 받는 사람도 더는 볼 수 없어요. 쓴 편지와 사진도 모두 지워지고, 되돌릴 수 없어요.</Lines></p>
        {error && <p role="alert" style={{ margin: 0, fontSize: 13, lineHeight: '20px', color: ui.accent }}>{error}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginTop: 4 }}>
          <button type="button" disabled={busy} onClick={() => setAsking(false)} style={{ ...btn, border: `1.5px solid ${ui.ink}`, background: 'none', color: ui.ink }}>
            그대로 두기
          </button>
          <button type="button" disabled={busy} onClick={remove} style={{ ...btn, border: 'none', background: ui.ink, color: ui.paper, opacity: busy ? 0.5 : 1 }}>
            {busy ? '지우는 중' : '지우기'}
          </button>
        </div>
      </Dialog>
    );
  }

  const note =
    kind === 'single'
      ? '링크 하나를 여러 사람에게 보내도 돼요. 받는 사람마다 자기 화면에서 봉투를 따로 열어요.'
      : emptyCount > 0
        ? `아직 ${emptyCount}칸이 비어 있어요. 빈 칸은 날짜가 와도 "준비 중"으로 보여요. 링크를 보낸 뒤에도 채울 수 있어요.`
        : '모든 칸을 채웠어요. 링크를 보낸 뒤에도 내용을 고칠 수 있어요.';
  return (
    <Dialog ui={ui} label="전달 링크" onClose={onClose}>
      <DialogHead ui={ui} title="전달 링크" onClose={onClose} />
      <p style={{ margin: '-8px 0 0', fontSize: 14, lineHeight: '22px', color: ui.sub }}><Lines>받는 사람에게 보내는 링크예요. 이 링크로는 내용을 고칠 수 없어요.</Lines></p>
      <LinkRow ui={ui} label="전달 링크" who="받는 사람에게" url={`${origin}/c/${viewId}`} />
      <div style={{ padding: '10px 14px', borderRadius: 8, background: ui.note, fontSize: 14, lineHeight: '22px' }}><Lines>{note}</Lines></div>
      <div style={{ height: 1, flexShrink: 0, background: ui.line }} />
      <LinkRow ui={ui} label="수정용 링크" who="나만 보관" url={`${origin}/edit/${editId}`} small />
      <p style={{ margin: '-6px 0 0', fontSize: 13, lineHeight: '20px', color: ui.sub }}><Lines>이 페이지의 주소예요. 받는 사람에게는 보내지 마세요.</Lines></p>
      <div style={{ height: 1, flexShrink: 0, background: ui.line }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 13, lineHeight: '20px', color: ui.sub }}>
        <span>{formatFull(keepUntil)}까지 보관하고, 그 뒤에는 지워요.</span>
        <button type="button" onClick={() => setAsking(true)} style={{ flexShrink: 0, height: 44, padding: 0, border: 'none', background: 'none', color: ui.sub, fontSize: 13, textDecoration: 'underline' }}>
          지금 지우기
        </button>
      </div>
    </Dialog>
  );
}
