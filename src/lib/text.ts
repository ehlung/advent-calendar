// 글자 수 세기. 브라우저와 서버가 이 파일을 같이 쓴다.
// 눈에 보이는 글자 하나를 1자로 센다. 한글 한 글자, 이모지 하나, 국기 하나가 모두 1자다.

export const LIMITS = {
  /** 제목 글자 수 */
  title: 12,
  /** 캘린더 하루 칸의 편지 글자 수 */
  dayLetter: 500,
  /** 일회성 엽서와 마지막 선물의 편지 글자 수 */
  longLetter: 1000,
  /** 엽서 하나의 사진 수 */
  photos: 3,
  /** 캘린더의 일수 */
  days: 31,
  /** 사진 한 장의 크기 */
  photoBytes: 5 * 1024 * 1024,
  /** 글자 하나에 꾸밈 조각을 끝없이 붙이는 것을 막는 바이트 상한 */
  titleBytes: 1024,
  letterBytes: 32 * 1024,
} as const;

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const encoder = new TextEncoder();

/** 줄 바꿈을 한 가지로 맞춘다. 브라우저마다 \r\n과 \n이 섞여 온다 */
export function normalizeText(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

/** 눈에 보이는 글자 수. 공백과 줄 바꿈도 센다 */
export function countChars(text: string): number {
  return Array.from(segmenter.segment(text)).length;
}

/** 눈에 보이는 글자 단위로 나눈다 */
export function graphemes(text: string): string[] {
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

/** 글자 수가 max를 넘으면 앞에서부터 max자만 남긴다 */
export function clampChars(text: string, max: number): string {
  let count = 0;
  for (const { index } of segmenter.segment(text)) {
    if (count === max) return text.slice(0, index);
    count += 1;
  }
  return text;
}

export function byteLength(text: string): number {
  return encoder.encode(text).length;
}
