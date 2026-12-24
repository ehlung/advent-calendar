// 사진 저장소(Neon Object Storage, S3 방식).
// 사진은 브라우저가 올리기 주소로 직접 올리고, 서버는 주소를 만들고 확인하고 지우는 일만 한다.
import 'server-only';
import {
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

/** 올리기 주소를 쓸 수 있는 시간(초) */
const UPLOAD_TTL = 5 * 60;

/** 사진 주소는 바뀌지 않으므로 브라우저가 오래 저장해 두게 한다 */
export const PHOTO_CACHE_CONTROL = 'public, max-age=31536000, immutable';
export const PHOTO_CONTENT_TYPE = 'image/jpeg';

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name}이 없다. .env.local을 확인한다.`);
  return value;
}

let cached: S3Client | undefined;

function client(): S3Client {
  if (!cached) {
    cached = new S3Client({
      endpoint: env('S3_ENDPOINT'),
      region: env('S3_REGION'),
      // Neon 저장소는 주소 뒤에 통 이름을 붙이는 방식만 받는다
      forcePathStyle: true,
      credentials: {
        accessKeyId: env('S3_ACCESS_KEY_ID'),
        secretAccessKey: env('S3_SECRET_ACCESS_KEY'),
      },
    });
  }
  return cached;
}

/**
 * 화면용 작은 사진의 파일 이름. 큰 사진 이름의 ".jpg"를 ".s.jpg"로 바꾼 것이다.
 * 두 파일은 늘 같이 올리고 같이 지운다.
 */
export function smallKeyOf(key: string): string {
  return key.replace(/\.jpg$/, '.s.jpg');
}

/** 누구나 열 수 있는 사진 주소 */
export function publicUrl(key: string): string {
  return `${env('S3_ENDPOINT')}/${env('S3_BUCKET')}/${key}`;
}

/** 5분 동안 쓸 수 있는 올리기 주소. 브라우저는 이 주소에 headers를 붙여 PUT으로 올린다 */
export async function createUploadUrl(key: string): Promise<{ url: string; headers: Record<string, string> }> {
  const command = new PutObjectCommand({
    Bucket: env('S3_BUCKET'),
    Key: key,
    ContentType: PHOTO_CONTENT_TYPE,
    CacheControl: PHOTO_CACHE_CONTROL,
  });
  const url = await getSignedUrl(client(), command, {
    expiresIn: UPLOAD_TTL,
    // 이 두 머리말을 서명에 넣어, 다른 값으로는 올릴 수 없게 한다
    signableHeaders: new Set(['content-type', 'cache-control']),
  });
  return { url, headers: { 'Content-Type': PHOTO_CONTENT_TYPE, 'Cache-Control': PHOTO_CACHE_CONTROL } };
}

/** 올라온 파일의 크기와 형식. 파일이 없으면 null */
export async function statObject(key: string): Promise<{ bytes: number; contentType: string | null } | null> {
  try {
    const head = await client().send(new HeadObjectCommand({ Bucket: env('S3_BUCKET'), Key: key }));
    return { bytes: head.ContentLength ?? 0, contentType: head.ContentType ?? null };
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (status === 404) return null;
    throw error;
  }
}

/** 파일 여러 개를 지운다. 없는 파일은 그냥 넘어간다 */
export async function deleteObjects(keys: string[]): Promise<void> {
  // 한 번에 1000개까지 지울 수 있다
  for (let i = 0; i < keys.length; i += 1000) {
    const batch = keys.slice(i, i + 1000);
    await client().send(
      new DeleteObjectsCommand({
        Bucket: env('S3_BUCKET'),
        Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
      }),
    );
  }
}

/** 통 안의 모든 파일. 정리 작업이 주인 없는 파일을 찾는 데 쓴다 */
export async function listObjects(): Promise<{ key: string; lastModified: Date }[]> {
  const found: { key: string; lastModified: Date }[] = [];
  let token: string | undefined;
  do {
    const page = await client().send(
      new ListObjectsV2Command({ Bucket: env('S3_BUCKET'), ContinuationToken: token }),
    );
    for (const item of page.Contents ?? []) {
      if (item.Key && item.LastModified) found.push({ key: item.Key, lastModified: item.LastModified });
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
  return found;
}
