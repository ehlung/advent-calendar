import type { Metadata, Viewport } from 'next';
import { Bagel_Fat_One, Gowun_Batang, Gowun_Dodum, Great_Vibes, Noto_Serif_KR, Special_Elite } from 'next/font/google';
import './globals.css';

// 글꼴은 next/font가 빌드할 때 내려받아 같은 도메인에서 내보낸다. 쓰는 곳은 src/themes/tokens.ts의 FONT다.
const bagel = Bagel_Fat_One({ weight: '400', subsets: ['latin'], variable: '--font-bagel' });
const dodum = Gowun_Dodum({ weight: '400', subsets: ['latin'], variable: '--font-dodum' });
const batang = Gowun_Batang({ weight: ['400', '700'], subsets: ['latin'], variable: '--font-batang' });
const elite = Special_Elite({ weight: '400', subsets: ['latin'], variable: '--font-elite' });
const serifKr = Noto_Serif_KR({ weight: ['300', '500', '700', '900'], subsets: ['latin'], variable: '--font-serif-kr', preload: false });
const vibes = Great_Vibes({ weight: '400', subsets: ['latin'], variable: '--font-vibes', preload: false });

export const metadata: Metadata = {
  title: '겨울우체국',
  description: '한 해의 끝과 시작에 부치는 엽서. 사진, 편지, 음악을 담아 링크로 보내요.',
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
      <body>{children}</body>
    </html>
  );
}
