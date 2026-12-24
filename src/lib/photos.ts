'use client';

// 사진을 브라우저에서 줄여서 저장소에 바로 올린다. 크기 제한을 사람에게 드러내지 않고 우리가 맞춘다.
// 형식도 가리지 않는다. 브라우저가 열 수 있으면 그대로 줄이고, HEIC를 열지 못하면 변환기로 푼다 (src/lib/heic.ts).
// 한 장을 두 가지 크기로 올린다. 큰 사진은 긴 변 2048px, 화면용 작은 사진은 긴 변 1280px이고 둘 다 JPEG 화질 85다.
// 엽서는 작은 사진으로 그리고, 큰 사진은 크게 볼 때만 받는다. 서버는 5MB를 넘는 파일을 받지 않는다 (docs/04-데이터구조.md).
import { requestUploadsAction } from '@/app/actions';
import { decodeHeic, looksLikeHeic } from '@/lib/heic';
import { LIMITS } from '@/lib/text';
import type { PhotoInput } from '@/types/mail';

const MAX_SIDE = 2048;
const SMALL_SIDE = 1280;

/** 쓰기 화면에서 다루는 사진. key가 있으면 이미 저장소에 있는 것이고, blob이 있으면 아직 올리지 않은 것이다 */
export type DraftPhoto = { id: string; url: string; width: number; height: number; key?: string; blob?: Blob; small?: Blob };

export const CANNOT_OPEN = '이 사진은 이 브라우저에서 열 수 없어요. JPG나 PNG로 바꿔서 넣어 주세요.';

type Source = { image: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: Blob): Promise<Source> {
  if ('createImageBitmap' in window) {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // 아래의 img 방식으로 한 번 더 해 본다
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
  }
  // 브라우저가 열지 못한 것이 HEIC이면 변환기를 내려받아 푼다
  try {
    if (await looksLikeHeic(file)) {
      const bitmap = await decodeHeic(file);
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    }
  } catch {
    // 아래에서 열 수 없다고 알린다
  }
  throw new Error(CANNOT_OPEN);
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(CANNOT_OPEN))), 'image/jpeg', quality));

/** 긴 변이 side를 넘지 않게 줄인 JPEG를 만든다 */
async function shrink(source: Source, side: number): Promise<{ blob: Blob; width: number; height: number }> {
  const ratio = Math.min(1, side / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * ratio));
  const height = Math.max(1, Math.round(source.height * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error(CANNOT_OPEN);
  // 투명한 배경은 JPEG에서 검게 나오므로 흰색을 먼저 깐다
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source.image, 0, 0, width, height);
  let blob = await toJpeg(canvas, 0.85);
  for (const q of [0.75, 0.6]) {
    if (blob.size <= LIMITS.photoBytes) break;
    blob = await toJpeg(canvas, q);
  }
  return { blob, width, height };
}

/** 고른 파일을 줄인 JPEG로 바꾼다. 형식은 브라우저가 열 수 있는 것이면 무엇이든 된다 */
export async function prepare(file: File): Promise<DraftPhoto> {
  const source = await decode(file);
  try {
    if (!source.width || !source.height) throw new Error(CANNOT_OPEN);
    const full = await shrink(source, MAX_SIDE);
    // 원본이 이미 작으면 작은 사진을 따로 만들지 않는다
    const small = Math.max(source.width, source.height) > SMALL_SIDE ? (await shrink(source, SMALL_SIDE)).blob : undefined;
    return { id: crypto.randomUUID(), url: URL.createObjectURL(small ?? full.blob), width: full.width, height: full.height, blob: full.blob, small };
  } finally {
    source.close();
  }
}

/** 아직 올리지 않은 사진을 올리고, 서버에 보낼 목록을 순서대로 돌려준다 */
export async function uploadDrafts(editId: string | null, photos: DraftPhoto[]): Promise<{ ok: true; value: PhotoInput[] } | { ok: false; error: string }> {
  const fresh = photos.filter((p) => !p.key && p.blob);
  const keys = new Map<string, string>();
  if (fresh.length > 0) {
    const ticket = await requestUploadsAction(editId, fresh.length);
    if (!ticket.ok) return ticket;
    try {
      await Promise.all(
        fresh.map(async (photo, i) => {
          const { key, url, smallUrl, headers } = ticket.value[i];
          const put = async (to: string, body: Blob) => {
            const response = await fetch(to, { method: 'PUT', headers, body });
            if (!response.ok) throw new Error(String(response.status));
          };
          await Promise.all([put(url, photo.blob!), photo.small ? put(smallUrl, photo.small) : null]);
          keys.set(photo.id, key);
        }),
      );
    } catch {
      return { ok: false, error: '사진을 올리지 못했어요. 연결을 확인하고 다시 저장해 주세요.' };
    }
  }
  const value: PhotoInput[] = [];
  for (const p of photos) {
    const key = p.key ?? keys.get(p.id);
    if (key) value.push({ key, width: p.width, height: p.height });
  }
  return { ok: true, value };
}
