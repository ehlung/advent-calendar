'use client';

// 사진을 브라우저에서 줄여서 저장소에 바로 올린다. 크기 제한을 사람에게 드러내지 않고 우리가 맞춘다.
// 긴 변 2048px, JPEG 화질 85. 서버는 5MB를 넘는 파일을 받지 않는다 (docs/04-데이터구조.md).
import { requestUploadsAction } from '@/app/actions';
import { LIMITS } from '@/lib/text';
import type { PhotoInput } from '@/types/mail';

const MAX_SIDE = 2048;

/** 쓰기 화면에서 다루는 사진. key가 있으면 이미 저장소에 있는 것이고, blob이 있으면 아직 올리지 않은 것이다 */
export type DraftPhoto = { id: string; url: string; width: number; height: number; key?: string; blob?: Blob };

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
    throw new Error(CANNOT_OPEN);
  }
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(CANNOT_OPEN))), 'image/jpeg', quality));

/** 고른 파일을 줄인 JPEG로 바꾼다. 형식은 브라우저가 열 수 있는 것이면 무엇이든 된다 */
export async function prepare(file: File): Promise<DraftPhoto> {
  const source = await decode(file);
  try {
    if (!source.width || !source.height) throw new Error(CANNOT_OPEN);
    const ratio = Math.min(1, MAX_SIDE / Math.max(source.width, source.height));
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
    return { id: crypto.randomUUID(), url: URL.createObjectURL(blob), width, height, blob };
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
          const { key, url, headers } = ticket.value[i];
          const response = await fetch(url, { method: 'PUT', headers, body: photo.blob });
          if (!response.ok) throw new Error(String(response.status));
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
