'use client';

// 사진을 화면에 그리기 전에 미리 받아 둔다. 저장소의 사진은 주소가 바뀌지 않아서 브라우저가 받은 것을 그대로 다시 쓴다.
const asked = new Set<string>();

export function preloadImages(urls: string[]) {
  for (const url of urls) {
    if (asked.has(url)) continue;
    asked.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}
