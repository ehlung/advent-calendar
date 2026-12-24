// Postgres(Neon) 연결. HTTP로 질의하므로 연결을 열어 두지 않는다.
import 'server-only';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let cached: NeonQueryFunction<false, false> | undefined;

/** 처음 쓸 때 만든다. 환경 변수가 없는 빌드 단계에서 모듈을 불러와도 오류가 나지 않게 하려는 것이다 */
export function db(): NeonQueryFunction<false, false> {
  if (!cached) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL이 없다. .env.local을 확인한다.');
    cached = neon(url);
  }
  return cached;
}
