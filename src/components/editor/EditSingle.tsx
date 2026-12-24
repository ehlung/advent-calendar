'use client';

// 일회성 엽서 고치기. 캘린더가 없으므로 돌아갈 곳이 없고, 머리말에 전달 링크가 있다.
import { useEffect, useState } from 'react';
import { saveCardAction } from '@/app/actions';
import { CardEditor } from '@/components/editor/CardEditor';
import { LinkSheet } from '@/components/editor/LinkSheet';
import { DraftCard } from '@/components/editor/Preview';
import { saveMine } from '@/lib/mine';
import { UI } from '@/themes/tokens';
import type { EditData } from '@/types/mail';

type Data = Extract<EditData, { kind: 'single' }>;

export function EditSingle({ editId, data }: { editId: string; data: Data }) {
  const { theme, card } = data;
  const ui = UI[theme];
  const [sheet, setSheet] = useState(false);
  const fallback = card.cardDate ?? data.createdAt.slice(0, 10);

  useEffect(() => {
    saveMine({ editId, viewId: data.viewId, kind: 'single', theme, title: card.title });
  }, [editId, data.viewId, theme, card.title]);

  return (
    <>
      <CardEditor
        theme={theme}
        mode="single"
        editId={editId}
        initial={card}
        defaultDate={fallback}
        header={() => (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44, flexShrink: 0 }}>
            <h1 style={{ margin: 0, ...ui.heading, color: ui.accent }}>엽서 쓰기</h1>
            <button type="button" onClick={() => setSheet(true)} style={{ height: 44, padding: '0 0 0 8px', border: 'none', background: 'none', color: ui.ink, fontSize: 14, textDecoration: 'underline' }}>
              전달 링크
            </button>
          </div>
        )}
        preview={(draft) => <DraftCard theme={theme} draft={draft} date={draft.cardDate ?? fallback} />}
        onSave={(input) => saveCardAction(editId, 1, input)}
      />
      {sheet && <LinkSheet ui={ui} kind="single" editId={editId} viewId={data.viewId} keepUntil={data.keepUntil} onClose={() => setSheet(false)} />}
    </>
  );
}
