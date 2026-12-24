// 노래 찾기. Apple의 iTunes Search API를 브라우저에서 바로 부른다 (docs/decisions/2026-12-24-노래-방식.md).
// 분당 약 20회 제한이 있어서, 글자를 칠 때마다가 아니라 입력이 멈췄을 때 한 번만 부른다.
// 노래 방식을 바꾸게 되면 이 파일과 src/components/player 폴더만 고치면 된다.
import type { Song } from '@/types/mail';

type Track = {
  kind?: string;
  trackId?: number;
  trackName?: string;
  artistName?: string;
  previewUrl?: string;
  trackViewUrl?: string;
};

/** 한국 스토어는 결과가 없어서 미국 스토어에서 찾는다. 한글로 찾아도 제목은 대부분 영어로 나온다 */
const STORE = 'US';

export async function searchSongs(term: string, signal?: AbortSignal): Promise<Song[]> {
  const query = term.trim();
  if (!query) return [];
  // media=music은 넣지 않는다. iOS Safari는 이 조건이 붙은 주소로 가는 요청을 막아서(Load failed) 아이폰에서 노래를 찾을 수 없게 된다.
  // entity=song만으로도 노래만 나오고, 결과도 같다. 확인한 방법은 docs/decisions/2026-12-24-노래-방식.md에 있다.
  const url = `https://itunes.apple.com/search?${new URLSearchParams({ term: query, country: STORE, entity: 'song', limit: '12' })}`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`노래 검색 실패: ${response.status}`);
  const body = (await response.json()) as { results?: Track[] };
  const songs: Song[] = [];
  for (const t of body.results ?? []) {
    // 미리듣기가 없는 곡은 엽서에서 재생할 수 없으므로 뺀다
    if (typeof t.trackId !== 'number' || !t.trackName || !t.artistName || !t.previewUrl) continue;
    songs.push({ trackId: t.trackId, title: t.trackName, artist: t.artistName, previewUrl: t.previewUrl, storeUrl: t.trackViewUrl ?? null });
  }
  return songs;
}
