// 링크와 사진 파일에 쓰는 무작위 이름.
import 'server-only';
import { createHash, randomBytes } from 'node:crypto';

/** 전달 링크 /c/[viewId]의 id. 무작위 16바이트, 22자 */
export function newViewId(): string {
  return randomBytes(16).toString('base64url');
}

/** 수정용 링크 /edit/[editId]의 id. 무작위 24바이트, 32자 */
export function newEditId(): string {
  return randomBytes(24).toString('base64url');
}

/** 수정용 링크의 id는 그대로 저장하지 않고 이 값만 저장한다 */
export function hashEditId(editId: string): string {
  return createHash('sha256').update(editId).digest('hex');
}

/** 저장소 안의 사진 파일 이름. 무작위 16바이트에 .jpg를 붙인다 */
export function newStorageKey(): string {
  return `${randomBytes(16).toString('base64url')}.jpg`;
}

export function isViewId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{22}$/.test(value);
}

export function isEditId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{32}$/.test(value);
}
