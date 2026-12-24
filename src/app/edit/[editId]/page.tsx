import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { EditCalendar } from '@/components/editor/EditCalendar';
import { EditSingle } from '@/components/editor/EditSingle';
import { H1, Lines, PaperPage, primary } from '@/components/ui/shell';
import { loadEdit } from '@/lib/mails';
import { UI } from '@/themes/tokens';

// 수정용 링크는 주소를 아는 사람만 쓴다. 검색에 걸리지 않게 하고, 다른 사이트로 나갈 때 주소가 따라가지 않게 한다.
// 메신저에 잘못 붙였을 때 알아챌 수 있게, 미리보기는 그림 없이 수정용 링크라고만 알린다.
const SHARE = { title: '수정용 링크예요', description: '엽서를 고치는 링크예요. 받는 사람에게는 전달 링크를 보내 주세요.' };
export const metadata: Metadata = {
  title: '엽서 채우기 · 겨울우체국',
  description: SHARE.description,
  openGraph: { type: 'website', siteName: '겨울우체국', locale: 'ko_KR', ...SHARE },
  twitter: { card: 'summary', ...SHARE },
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

type Props = { params: Promise<{ editId: string }> };

async function Body({ params }: Props) {
  const { editId } = await params;
  await connection();
  const data = await loadEdit(editId);
  if (!data) {
    return (
      <PaperPage>
        <div style={{ height: 44, flexShrink: 0 }} />
        <H1>링크를 찾을 수 없어요</H1>
        <p className="keep" style={{ margin: 0, fontSize: 14, lineHeight: '22px', color: UI.christmas.sub }}><Lines>수정용 링크가 맞는지 확인해 주세요. 보관 기간이 지났거나 지운 것일 수도 있어요.</Lines></p>
        <div className="spacer" />
        <Link href="/" style={primary()}>
          첫 화면으로
        </Link>
      </PaperPage>
    );
  }
  return data.kind === 'calendar' ? <EditCalendar editId={editId} data={data} /> : <EditSingle editId={editId} data={data} />;
}

export default function EditPage({ params }: Props) {
  return (
    <Suspense fallback={<PaperPage>{null}</PaperPage>}>
      <Body params={params} />
    </Suspense>
  );
}
