'use client';

import { useWindowSize } from '@/lib/useWindowSize';

/**
 * 화면 높이를 재서 --app-h에 적어 두게 하는 자리. 그리는 것은 없다.
 * 화면 높이에 맞추는 CSS는 100svh 대신 이 값을 쓴다. 값이 정해지는 방식은 src/lib/useWindowSize.ts에 있다.
 */
export function SteadyHeight() {
  useWindowSize();
  return null;
}
