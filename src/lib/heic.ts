'use client';

// HEIC 사진을 브라우저 안에서 푼다. Safari 17 이상만 HEIC를 직접 열 수 있어서, 다른 브라우저에서는 여기를 거친다.
// 변환기(libheif-js, LGPL-3.0)는 2MB쯤 되므로 HEIC를 열지 못했을 때만 내려받는다. 고치지 않고 그대로 쓴다.
// 고른 근거와 시험 결과는 docs/04-데이터구조.md의 "사진 형식"에 있다.

type HeifImage = {
  get_width(): number;
  get_height(): number;
  display(target: { data: Uint8ClampedArray; width: number; height: number }, done: (result: { data: Uint8ClampedArray } | null) => void): void;
  free?: () => void;
};
type Libheif = { HeifDecoder: new () => { decode(data: Uint8Array): HeifImage[] }; ready?: Promise<unknown> };

/** 풀었을 때 화소 수의 상한. 화소 하나에 4바이트가 들어서, 이보다 크면 폰에서 메모리가 모자랄 수 있다 */
const MAX_PIXELS = 64_000_000;

/** 파일 머리의 형식 표시. HEIC 계열이 쓰는 것들이다 */
const BRANDS = new Set(['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx', 'hevm', 'hevs', 'mif1', 'msf1']);

/** 파일 이름이나 종류 표시는 믿지 않고 내용의 앞머리로 판단한다 */
export async function looksLikeHeic(file: Blob): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (head.length < 12) return false;
  const text = (from: number, to: number) => String.fromCharCode(...head.slice(from, to));
  return text(4, 8) === 'ftyp' && BRANDS.has(text(8, 12));
}

let loading: Promise<Libheif> | undefined;

function load(): Promise<Libheif> {
  loading ??= (async () => {
    const factory = (await import('libheif-js/libheif-wasm/libheif-bundle.mjs')).default;
    const lib = (await factory()) as Libheif;
    if (lib.ready) await lib.ready;
    return lib;
  })();
  // 내려받다 실패했으면 다음에 다시 받는다
  loading.catch(() => {
    loading = undefined;
  });
  return loading;
}

/** HEIC 파일의 대표 사진을 푼다. 사진의 방향은 변환기가 맞춰 준다 */
export async function decodeHeic(file: Blob): Promise<ImageBitmap> {
  const lib = await load();
  const images = new lib.HeifDecoder().decode(new Uint8Array(await file.arrayBuffer()));
  try {
    const image = images[0];
    if (!image) throw new Error('사진이 없다');
    const width = image.get_width();
    const height = image.get_height();
    if (!width || !height || width * height > MAX_PIXELS) throw new Error('사진이 너무 크다');
    const pixels = await new Promise<Uint8ClampedArray>((resolve, reject) =>
      image.display({ data: new Uint8ClampedArray(width * height * 4), width, height }, (result) => (result ? resolve(result.data) : reject(new Error('풀지 못했다')))),
    );
    return await createImageBitmap(new ImageData(pixels as Uint8ClampedArray<ArrayBuffer>, width, height));
  } finally {
    for (const image of images) image.free?.();
  }
}
