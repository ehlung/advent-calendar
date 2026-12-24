// 링크를 메신저에 붙였을 때 보이는 제목, 설명, 그림을 정한다. 기준은 docs/03-디자인.md의 "공유 미리보기"에 있다.
// 엽서 한 장은 엽서 제목을 보여 주고, 캘린더는 내용을 감춘 채 몇 장이 언제 열리는지만 알린다.
import type { ViewData } from '@/types/mail';
import { formatMonthDay, parts } from './dates';

export const SITE_NAME = '겨울우체국';
export const SITE_LEAD = '한 해의 끝과 시작에 부치는 엽서';
export const HOME_IMAGE = '/og/home.jpg';
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/** 사이트의 주소. 미리보기 그림의 주소를 만들 때 쓴다 */
export function siteUrl(): string {
  if (process.env.SITE_URL) return process.env.SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return 'http://localhost:3000';
}

/** 끝나는 날. 시작과 같은 달이면 날짜만 적어 문장을 줄인다 */
function endLabel(start: string, end: string): string {
  const a = parts(start);
  const b = parts(end);
  return a.year === b.year && a.month === b.month ? `${b.day}일` : formatMonthDay(end);
}

export type Share = { title: string; description: string; image: string };

export function shareOf(data: ViewData | null): Share {
  if (!data) return { title: SITE_NAME, description: SITE_LEAD, image: HOME_IMAGE };
  const sheep = data.theme === 'sheep-2027';
  const noun = sheep ? '연하장' : '엽서';
  const arrived = sheep ? '연하장이 도착했어요' : '엽서가 도착했어요';
  if (data.kind === 'single') {
    return { title: data.card.title.trim() || arrived, description: `${arrived}.`, image: `/og/${data.theme}-single.jpg` };
  }
  return {
    title: `${noun} ${data.days.length}장이 도착했어요`,
    description: `${formatMonthDay(data.startDate)}부터 ${endLabel(data.startDate, data.endDate)}까지 하루에 한 장씩 열려요.`,
    image: `/og/${data.theme}-calendar.jpg`,
  };
}
