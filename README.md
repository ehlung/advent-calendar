# 겨울우체국

사진, 편지, 음악을 담아 링크로 보내는 연말연시 엽서입니다. 회원가입이 없습니다. 엽서 한 장만 보낼 수도 있고, 하루에 한 칸씩 열리는 캘린더로 만들 수도 있습니다.

https://winter-post-office.vercel.app 에서 쓸 수 있습니다.

## 실행

Node.js 20.9 이상이 필요합니다.

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 배포용 빌드 |
| `npm start` | 빌드한 결과 실행 |
| `npm run lint` | 코드 검사 |
| `npm test` | 단위 시험 |
| `npm run db:migrate` | `db/migrations`의 SQL을 DB에 적용 |

## 환경 변수

`.env.example`을 `.env.local`로 복사한 뒤 값을 채웁니다. `.env.local`은 git에 올라가지 않습니다.

```bash
cp .env.example .env.local
```

값은 Neon 프로젝트에서 받습니다. 값을 채운 뒤 `npm run db:migrate`로 표를 만듭니다.

`CRON_SECRET`은 직접 만든 16자 이상의 무작위 문자열입니다. 정리 작업 주소를 아무나 부르지 못하게 막는 값입니다.

## 배포

Vercel에 올립니다. 프로젝트와 연결한 폴더에서 아래 명령을 실행합니다. GitHub에 올린다고 자동으로 배포되지는 않습니다.

```bash
npx vercel deploy --prod
```

Vercel 프로젝트의 프로덕션 환경 변수에 `.env.example`의 값들을 넣어 둡니다. `SITE_URL`은 비워 두면 Vercel이 주는 프로덕션 주소를 씁니다. 프레임워크와 함수 지역(싱가포르), 정리 작업 예약은 `vercel.json`에 있습니다.

## 정리 작업

보관 기한이 지난 캘린더와 엽서는 `/api/cron/cleanup`이 지웁니다. Vercel에 배포하면 `vercel.json`의 예약에 따라 하루에 한 번 실행됩니다(UTC 19시, 한국 시간 새벽 4시에서 한 시간 안). Vercel 프로젝트의 환경 변수에 `CRON_SECRET`을 넣어야 동작합니다.

로컬에서는 이렇게 부릅니다.

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/cleanup
```

## 구성

| 역할 | 사용하는 것 |
|---|---|
| 화면과 서버 코드 | Next.js (App Router, TypeScript, Tailwind CSS) |
| DB | Neon Postgres |
| 사진 저장 | Neon Object Storage (S3 방식) |
| 배포 | Vercel |

이렇게 정한 이유는 [docs/decisions/2026-12-23-스택-선택.md](docs/decisions/2026-12-23-스택-선택.md)에 있습니다.

## 가져다 쓴 코드

아이폰 사진 형식(HEIC)을 열지 못하는 브라우저에서는 [libheif-js](https://github.com/catdad-experiments/libheif-js) 1.23.7을 내려받아 사진을 풉니다. [libheif](https://github.com/strukturag/libheif)와 [libde265](https://github.com/strukturag/libde265)를 묶은 배포본이고 LGPL v3입니다. 고치지 않고 그대로 씁니다. 사이트에서는 `/licenses` 화면에 같은 내용을 적었습니다.

## 폴더

```
├── docs/                    기획, 화면, 디자인, 결정 기록
├── db/migrations/           DB 테이블 변경 이력
├── public/themes/           테마별 일러스트와 질감 이미지
├── public/og/               링크를 붙였을 때 보이는 그림
├── public/badges/           Apple Music 배지
└── src/
    ├── app/
    │   ├── page.tsx         첫 화면
    │   ├── create/          만들기
    │   ├── c/[viewId]/      받는 사람 화면
    │   ├── edit/[editId]/   수정 화면
    │   ├── licenses/        오픈소스 고지
    │   ├── actions.ts       저장, 사진 올리기, 지우기 (서버 함수)
    │   └── api/cron/        정리 작업
    ├── components/
    │   ├── home/            첫 화면의 그림, 이 기기에서 만든 것
    │   ├── editor/          만들기 흐름, 편집 캘린더, 엽서 쓰기
    │   ├── viewer/          받는 사람 캘린더, 봉투와 엽서
    │   ├── calendar/        캘린더 머리말, 칸 격자, 마지막 선물 띠
    │   ├── postcard/        엽서, 마지막 선물, 봉투
    │   ├── player/          30초 미리듣기 재생
    │   └── ui/              단추, 창, 아이콘
    ├── themes/              테마별 색, 글꼴, 칸 모양
    ├── lib/                 DB 연결, 저장소 연결, 날짜 계산, 칸 배치, 노래 찾기
    └── types/
```

테마는 `src/themes/`와 `public/themes/` 아래에 폴더 하나씩으로 나눕니다. 테마를 추가할 때는 두 곳에 폴더를 하나씩 더 만듭니다.

DB와 저장소에 접근하는 코드는 `src/lib/`에만 둡니다. 서비스를 다른 곳으로 옮길 때 이 폴더만 고치기 위해서입니다.

## 문서

- [docs/01-기획.md](docs/01-기획.md): 무엇을 만드는지
- [docs/02-화면흐름.md](docs/02-화면흐름.md): 만드는 사람과 받는 사람이 거치는 화면
- [docs/03-디자인.md](docs/03-디자인.md): 테마별 디자인 방향
- [docs/04-데이터구조.md](docs/04-데이터구조.md): 무엇을 어디에 저장하는지
- [docs/decisions/](docs/decisions/): 결정과 그 이유. 날짜순으로 쌓고 고치지 않습니다.

`AGENTS.md`는 Next.js가 자동으로 만들고 관리하는 파일입니다. 코딩 에이전트가 설치된 버전의 문서를 읽도록 안내합니다.
