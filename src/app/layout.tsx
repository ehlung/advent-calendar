import type { Metadata, Viewport } from 'next';
import { Bagel_Fat_One, Gowun_Batang, Gowun_Dodum, Great_Vibes, Noto_Serif_KR, Special_Elite } from 'next/font/google';
import { PageTint } from '@/components/ui/PageTint';
import { SteadyHeight } from '@/components/ui/SteadyHeight';
import { HOME_IMAGE, SHARE_IMAGE_SIZE, SITE_LEAD, SITE_NAME, siteUrl } from '@/lib/share';
import './globals.css';

// 글꼴은 next/font가 빌드할 때 내려받아 같은 도메인에서 내보낸다. 쓰는 곳은 src/themes/tokens.ts의 FONT다.
const bagel = Bagel_Fat_One({ weight: '400', subsets: ['latin'], variable: '--font-bagel' });
const dodum = Gowun_Dodum({ weight: '400', subsets: ['latin'], variable: '--font-dodum' });
const batang = Gowun_Batang({ weight: ['400', '700'], subsets: ['latin'], variable: '--font-batang' });
const elite = Special_Elite({ weight: '400', subsets: ['latin'], variable: '--font-elite' });
const serifKr = Noto_Serif_KR({ weight: ['300', '500', '700', '900'], subsets: ['latin'], variable: '--font-serif-kr', preload: false });
const vibes = Great_Vibes({ weight: '400', subsets: ['latin'], variable: '--font-vibes', preload: false });

// 링크를 붙였을 때의 미리보기는 여기서 기본값을 주고, 전달 링크와 수정용 링크는 각자 다시 정한다.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: SITE_NAME,
  description: `${SITE_LEAD}. 사진, 편지, 음악을 담아 링크로 보내요.`,
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'ko_KR', title: SITE_NAME, description: SITE_LEAD, images: [{ url: HOME_IMAGE, ...SHARE_IMAGE_SIZE }] },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: SITE_LEAD, images: [HOME_IMAGE] },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FBF3E1',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  const fonts = [bagel, dodum, batang, elite, serifKr, vibes].map((f) => f.variable).join(' ');
  return (
    <html lang="ko" className={fonts}>
      <body>
        <SteadyHeight />
        <PageTint />
        {children}
      </body>
    </html>
  );
}
