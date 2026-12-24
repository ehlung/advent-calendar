// 엽서 머리말에 적는 글. 받는 사람 화면과 쓰기 화면의 미리 보기가 함께 쓴다.
import { formatDotted, parts } from '@/lib/dates';
import { MONTHS } from '@/themes/tokens';
import type { DateString, Theme } from '@/types/mail';

/** 2027년은 정미년이다. 다른 해의 날짜에는 연도를 숫자로 적는다 */
export const era = (date: DateString): string => {
  const { year, month, day } = parts(date);
  return `${year === 2027 ? '丁未年' : year} ${month}.${day}`;
};

export type CardMeta = { headLeft: string; headRight: string; postmark: { mon: string; day: number } };

/** index와 total을 주면 캘린더의 칸, 주지 않으면 일회성 엽서다 */
export function cardMeta(theme: Theme, date: DateString, index?: number, total?: number): CardMeta {
  const { month, day } = parts(date);
  const postmark = { mon: MONTHS[month - 1], day };
  const nth = index && total ? `${index} / ${total}` : null;
  if (theme === 'christmas') return { headLeft: nth ? `TRACK ${nth}` : 'POSTCARD', headRight: formatDotted(date), postmark };
  return { headLeft: nth ? `謹賀新年 · ${nth}` : '謹賀新年', headRight: era(date), postmark };
}
