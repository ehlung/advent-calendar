'use client';

import { useEffect } from 'react';

/**
 * 화면 바깥을 지금 보이는 화면의 바탕색으로 칠하는 자리. 그리는 것은 없다.
 *
 * 폰에서는 페이지가 화면 전체를 덮지 못한다. 상태 표시줄 뒤, Safari 주소창 둘레, 끝에서 더 당겼을 때 보이는 곳은
 * html의 배경색으로 칠해진다. 그 색이 크림색 하나로 고정돼 있으면 빨간 화면의 위아래에 크림색 띠가 생긴다.
 *
 * 화면의 뿌리 요소는 data-tint에 자기 바탕색을 적어 둔다. 여기서는 보이는 것 가운데 문서에서 가장 뒤에 있는 것의 색을 쓴다.
 * 엽서를 열거나 미리 보기를 띄우면 그 겹침 화면이 뒤에 그려지므로 그 색으로 바뀐다. 가려 둔 화면(display: none)은 세지 않는다.
 */
export function PageTint() {
  useEffect(() => {
    let queued = 0;
    let last: string | null = null;
    const apply = () => {
      queued = 0;
      const shown = [...document.querySelectorAll<HTMLElement>('[data-tint]')].filter((el) => el.getClientRects().length > 0);
      const color = shown.at(-1)?.dataset.tint ?? '';
      // 같은 색이면 손대지 않는다. body의 style을 바꾸면 아래의 감시가 다시 불린다
      if (color === last) return;
      last = color;
      document.documentElement.style.backgroundColor = color;
      document.body.style.backgroundColor = color;
      if (color) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
    };
    const queue = () => {
      if (!queued) queued = requestAnimationFrame(apply);
    };
    apply();
    // 화면이 바뀌면 요소가 붙거나 떨어지고, 가릴 때는 hidden이나 style이 바뀐다
    const watcher = new MutationObserver(queue);
    watcher.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-tint', 'hidden', 'style'] });
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(queued);
    };
  }, []);
  return null;
}
