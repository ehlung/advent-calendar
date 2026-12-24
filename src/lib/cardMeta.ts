// 엽서 머리말에 적는 글. 받는 사람 화면과 쓰기 화면의 미리 보기가 함께 쓴다.
import { formatDotted, parts } from '@/lib/dates';
import { MONTHS } from '@/themes/tokens';
import type { DateString, Theme } from '@/types/mail';

/** 2027년은 정미년이다. 다른 해의 날짜에는 연도를 숫자로 적는다 */
export const era = (date: DateString): string => {
  const { year, month, day } = parts(date);
  return `${year === 2027 ? '丁未年' : year} ${month}.${day}`;
};

export type CardMeta = { headLeft: string; headRight: string; postmark: { mon: string; day: number }; stamp: number };

/** 일회성 엽서의 우표. 봉투에 붙은 초록 우표와 같은 색이다 */
const SINGLE_STAMP = 2;

/** index와 total을 주면 캘린더의 칸, 주지 않으면 일회성 엽서다 */
export function cardMeta(theme: Theme, date: DateString, index?: number, total?: number): CardMeta {
  const { month, day } = parts(date);
  const postmark = { mon: MONTHS[month - 1], day };
  const nth = index && total ? `${index} / ${total}` : null;
  // 캘린더의 칸은 캘린더에서 그 칸에 그린 우표와 같은 종류를 쓴다(칸 순서는 0부터 센다)
  const stamp = index ? index - 1 : SINGLE_STAMP;
  if (theme === 'christmas') return { headLeft: nth ? `TRACK ${nth}` : 'POSTCARD', headRight: formatDotted(date), postmark, stamp };
  return { headLeft: nth ? `謹賀新年 · ${nth}` : '謹賀新年', headRight: era(date), postmark, stamp };
}
