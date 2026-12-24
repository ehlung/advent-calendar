// 다른 사람이 만든 코드 가운데 고지 의무가 있는 것을 적는 화면. 지금은 HEIC 변환기(LGPL v3) 하나다.
import type { Metadata } from 'next';
import Link from 'next/link';
import { H1, Lines, PaperPage } from '@/components/ui/shell';
import { UI } from '@/themes/tokens';

export const metadata: Metadata = { title: '오픈소스 고지 · 겨울우체국' };

const ui = UI.christmas;

const LIBS = [
  { name: 'libheif', note: 'HEIC 파일을 읽어요', license: 'LGPL v3', href: 'https://github.com/strukturag/libheif' },
  { name: 'libde265', note: '사진의 압축을 풀어요', license: 'LGPL v3', href: 'https://github.com/strukturag/libde265' },
  { name: 'libheif-js 1.23.7', note: '위 둘을 브라우저용으로 묶은 배포본이에요', license: 'LGPL v3', href: 'https://github.com/catdad-experiments/libheif-js' },
];

const link = { color: ui.accent, textDecoration: 'underline', textUnderlineOffset: 3 } as const;

export default function LicensesPage() {
  return (
    <PaperPage>
      <H1>오픈소스 고지</H1>
      <p style={{ margin: 0 }}>
        <Lines>아이폰 사진 형식(HEIC)을 열지 못하는 브라우저에서는 아래 라이브러리를 내려받아 사진을 풀어요. 고치지 않고 배포본 그대로 써요.</Lines>
      </p>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {LIBS.map((lib) => (
          <li key={lib.name} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span>
              <a href={lib.href} style={link} rel="noreferrer">
                {lib.name}
              </a>{' '}
              <span style={{ fontSize: 13, color: ui.sub }}>{lib.license}</span>
            </span>
            <span style={{ fontSize: 13, lineHeight: '18px', color: ui.sub }}>{lib.note}</span>
          </li>
        ))}
      </ul>
      <p style={{ margin: 0, fontSize: 13, lineHeight: '20px', color: ui.sub }}>
        <span className="line">
          라이선스 전문은{' '}
          <a href="https://www.gnu.org/licenses/lgpl-3.0.html" style={link} rel="noreferrer">
            GNU LGPL v3
          </a>
          와{' '}
          <a href="https://www.gnu.org/licenses/gpl-3.0.html" style={link} rel="noreferrer">
            GNU GPL v3
          </a>
          에 있어요.
        </span>{' '}
        <span className="line">
          이 사이트의 소스는{' '}
          <a href="https://github.com/ehlung/winter-post-office" style={link} rel="noreferrer">
            GitHub
          </a>
          에 공개돼 있어요.
        </span>
      </p>
      <Link href="/" style={{ ...link, fontSize: 14 }}>
        첫 화면으로
      </Link>
    </PaperPage>
  );
}
