'use client';

// 창이나 겹침 화면이 떠 있는 동안 뒤의 화면이 스크롤되지 않게 잠근다.
// 스크롤바가 자리를 차지하는 환경에서는 스크롤바가 사라지면서 화면이 그 너비만큼 옆으로 밀린다.
// 잠그기 전과 뒤의 너비를 재서, 늘어난 만큼 body에 여백을 넣어 화면이 움직이지 않게 한다.
import { useEffect } from 'react';

let locks = 0;
let pad = 0;
let before = { overflow: '', paddingRight: '' };

/** 잠그면서 body에 넣은 여백. 창 너비를 잴 때 뺀다 */
export const lockPad = (): number => pad;

export function useScrollLock() {
  useEffect(() => {
    const body = document.body;
    const root = document.documentElement;
    if (locks === 0) {
      before = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
      const wide = root.clientWidth;
      body.style.overflow = 'hidden';
      pad = Math.max(0, root.clientWidth - wide);
      if (pad > 0) body.style.paddingRight = `${pad}px`;
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) {
        body.style.overflow = before.overflow;
        body.style.paddingRight = before.paddingRight;
        pad = 0;
      }
    };
  }, []);
}
