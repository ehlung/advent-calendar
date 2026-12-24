import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { cache, Suspense } from 'react';
import { H1, Lines, PaperPage, primary } from '@/components/ui/shell';
import { ViewCalendar } from '@/components/viewer/ViewCalendar';
import { ViewSingle } from '@/components/viewer/ViewSingle';
import { loadView } from '@/lib/mails';
import { SHARE_IMAGE_SIZE, SITE_NAME, shareOf } from '@/lib/share';
import { UI } from '@/themes/tokens';

type Props = { params: Promise<{ viewId: string }> };

// 미리보기와 화면이 같은 내용을 한 번만 읽게 한다
const getView = cache((viewId: string) => loadView(viewId));

// 전달 링크는 받은 사람만 본다. 검색에 걸리지 않게 하고, Apple Music으로 나갈 때 주소가 따라가지 않게 한다.
// 메신저에 붙였을 때의 제목과 그림은 src/lib/share.ts가 정한다.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { viewId } = await params;
  // 칸이 열렸는지는 지금 시각으로 정한다. 요청이 온 뒤에 읽어야 미리 만들어 둔 값이 남지 않는다.
  await connection();
  const share = shareOf(await getView(viewId));
  return {
    title: `엽서가 도착했어요 · ${SITE_NAME}`,
    description: share.description,
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'ko_KR', title: share.title, description: share.description, images: [{ url: share.image, ...SHARE_IMAGE_SIZE }] },
    twitter: { card: 'summary_large_image', title: share.title, description: share.description, images: [share.image] },
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
  };
}

async function Body({ params }: Props) {
  const { viewId } = await params;
  await connection();
  const data = await getView(viewId);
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
