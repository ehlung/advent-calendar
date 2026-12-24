import Link from 'next/link';
import { HomeArt } from '@/components/home/HomeArt';
import { MineButton } from '@/components/home/MineButton';
import { Lines, PaperPage, primary, secondary } from '@/components/ui/shell';
import { CALENDAR_BG, FONT, UI } from '@/themes/tokens';

const U = UI.christmas;

// 첫 화면. 화면 너비별 배치는 globals.css의 home-* 규칙이 정한다.
export default function HomePage() {
  return (
    <PaperPage wide home>
      <>
        <div style={{ height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="home-brand" style={{ color: '#8E2A22' }}>
            겨울우체국
          </span>
          <MineButton />
        </div>
        <div className="home-main">
          <div className="home-text">
            <div className="home-titles">
              <h1 className="home-title" style={{ margin: 0, fontFamily: FONT.bagel, fontWeight: 400, color: U.accent }}>
                한 해의 끝과 시작에
                <br />
                부치는 엽서
              </h1>
              <p className="home-lead" style={{ margin: 0 }}>
                사진, 편지, 음악을 담아 링크로 보내요.
              </p>
            </div>
            <div className="home-actions">
              <div className="home-buttons">
                <Link href="/create?kind=single" style={primary()}>
                  엽서 한 장 보내기
                </Link>
                <Link href="/create?kind=calendar" style={secondary()}>
                  캘린더 만들기
                </Link>
              </div>
              <p className="home-note" style={{ color: U.sub }}>
                <Lines>가입은 필요 없어요. 받는 사람도 링크만 열면 돼요.</Lines>
              </p>
            </div>
          </div>
          <div className="home-art" aria-hidden="true" style={{ ...CALENDAR_BG.christmas, padding: 20 }}>
            <HomeArt />
          </div>
        </div>
        {/* 맨 아래 여백 안에 작고 흐리게 둔다. 자리를 따로 차지하지 않아서 화면 높이에 영향이 없다 */}
        <div className="home-legal">
          <Link href="/licenses" style={{ color: U.sub }}>
            오픈소스 고지
          </Link>
        </div>
      </>
    </PaperPage>
  );
}
