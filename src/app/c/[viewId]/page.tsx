import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { H1, Lines, PaperPage, primary } from '@/components/ui/shell';
import { ViewCalendar } from '@/components/viewer/ViewCalendar';
import { ViewSingle } from '@/components/viewer/ViewSingle';
import { loadView } from '@/lib/mails';
import { UI } from '@/themes/tokens';

// 전달 링크는 받은 사람만 본다. 검색에 걸리지 않게 하고, Apple Music으로 나갈 때 주소가 따라가지 않게 한다.
export const metadata: Metadata = {
  title: '엽서가 도착했어요 · 겨울우체국',
  description: '사진, 편지, 음악을 담은 엽서가 도착했어요.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

type Props = { params: Promise<{ viewId: string }> };

async function Body({ params }: Props) {
  const { viewId } = await params;
  await connection();
  const data = await loadView(viewId);
  if (!data) {
    return (
      <PaperPage>
        <div style={{ height: 44, flexShrink: 0 }} />
        <H1>엽서를 찾을 수 없어요</H1>
        <p className="keep" style={{ margin: 0, fontSize: 14, lineHeight: '22px', color: UI.christmas.sub }}><Lines>링크가 맞는지 확인해 주세요. 보관 기간이 지났거나 보낸 사람이 지운 것일 수도 있어요.</Lines></p>
        <div className="spacer" />
        <Link href="/" style={primary()}>
          첫 화면으로
        </Link>
      </PaperPage>
    );
  }
  return data.kind === 'calendar' ? <ViewCalendar data={data} /> : <ViewSingle data={data} />;
}

export default function ViewPage({ params }: Props) {
  return (
    <Suspense fallback={null}>
      <Body params={params} />
    </Suspense>
  );
}
