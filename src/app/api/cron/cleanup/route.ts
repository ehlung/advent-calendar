// 보관 기한이 지난 캘린더와 엽서, 주인 없는 사진 파일을 지우는 정리 작업.
// Vercel 예약 작업이 하루에 한 번 이 주소를 GET으로 부른다 (vercel.json).
// Vercel은 환경 변수 CRON_SECRET의 값을 Authorization 머리말에 실어 보낸다. 값이 맞지 않으면 아무것도 하지 않는다.
import { cleanup } from '@/lib/mails';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  const result = await cleanup();
  console.log('cleanup', result);
  return Response.json({ ok: true, ...result });
}
