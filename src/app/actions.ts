'use server';

// 화면이 부르는 서버 함수. 누구나 직접 호출할 수 있으므로 권한과 입력 검사는 모두 src/lib/mails.ts에서 한다.
// 수정용 링크의 id(editId)를 아는 사람만 고치거나 지울 수 있다.
import { refresh } from 'next/cache';
import {
  createCalendar,
  createPhotoUploads,
  createSingle,
  deleteMail,
  saveCard,
  saveGift,
} from '@/lib/mails';
import type { Result } from '@/types/mail';

const TROUBLE = '잠시 문제가 생겼어요. 조금 뒤에 다시 해 주세요.';

/** 예상하지 못한 오류는 기록만 하고, 사람에게는 같은 문장을 보여 준다 */
async function guard<T>(name: string, work: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await work();
  } catch (error) {
    console.error(`[${name}]`, error);
    return { ok: false, error: TROUBLE };
  }
}

/** 캘린더를 만든다. 링크 두 개의 id를 돌려준다 */
export async function createCalendarAction(input: unknown) {
  return guard('createCalendar', () => createCalendar(input));
}

/** 엽서 한 장을 써서 만든다. 링크 두 개의 id를 돌려준다 */
export async function createSingleAction(theme: unknown, card: unknown) {
  return guard('createSingle', () => createSingle(theme, card));
}

/** 사진을 올릴 주소를 받는다. 엽서 한 장을 처음 쓸 때만 editId가 없다 */
export async function requestUploadsAction(editId: string | null, count: number) {
  return guard('requestUploads', () => createPhotoUploads(editId === null ? null : String(editId), Number(count)));
}

/** 캘린더의 한 칸이나 일회성 엽서를 저장한다 */
export async function saveCardAction(editId: string, dayIndex: number, card: unknown) {
  const result = await guard('saveCard', () => saveCard(String(editId), Number(dayIndex), card));
  if (result.ok) refresh();
  return result;
}

/** 마지막 선물을 저장한다. 사진과 편지를 모두 비우면 선물을 뺀다 */
export async function saveGiftAction(editId: string, gift: unknown) {
  const result = await guard('saveGift', () => saveGift(String(editId), gift));
  if (result.ok) refresh();
  return result;
}

/** 캘린더나 엽서를 지운다. 되돌릴 수 없다 */
export async function deleteMailAction(editId: string) {
  return guard('deleteMail', () => deleteMail(String(editId)));
}
