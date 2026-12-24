// 서버와 화면이 함께 쓰는 자료 모양. 설명은 docs/04-데이터구조.md에 있다.

export type MailKind = 'calendar' | 'single';
export type Theme = 'christmas' | 'sheep-2027';

/** YYYY-MM-DD 꼴의 날짜 */
export type DateString = string;

export type Song = {
  trackId: number;
  title: string;
  artist: string;
  previewUrl: string;
  storeUrl: string | null;
};

export type Photo = {
  key: string;
  /** 화면에 그릴 때 쓰는 주소. 작은 사진(긴 변 1280px)이 있으면 그것이고, 없으면 fullUrl과 같다 */
  url: string;
  /** 큰 사진(긴 변 2048px)의 주소. 크게 볼 때 쓴다 */
  fullUrl: string;
  width: number;
  height: number;
};

/** 하루 칸이나 일회성 엽서 한 장의 내용 */
export type CardContent = {
  title: string;
  letter: string;
  photos: Photo[];
  song: Song;
  /** 일회성 엽서에만 있다. 엽서에 적을 날짜 */
  cardDate: DateString | null;
};

/** 마지막 선물의 내용. 사진이나 편지 가운데 하나는 있다 */
export type GiftContent = {
  letter: string;
  photos: Photo[];
};

/** 받는 사람에게 보이는 칸의 상태 */
export type DayState = 'open' | 'preparing' | 'locked';

export type ViewDay = {
  index: number;
  date: DateString;
  state: DayState;
  /** state가 open일 때만 들어 있다 */
  card: CardContent | null;
};

/** 전달 링크(/c/[viewId])로 내려보내는 것 */
export type ViewData =
  | {
      kind: 'calendar';
      theme: Theme;
      startDate: DateString;
      endDate: DateString;
      today: DateString;
      days: ViewDay[];
      /** none은 선물이 없는 것, locked는 있지만 아직 열 수 없는 것 */
      gift: { state: 'none' } | { state: 'locked' } | { state: 'open'; content: GiftContent };
    }
  | {
      kind: 'single';
      theme: Theme;
      card: CardContent;
    };

export type EditDay = {
  index: number;
  date: DateString;
  card: CardContent | null;
};

/** 수정용 링크(/edit/[editId])로 내려보내는 것 */
export type EditData = {
  viewId: string;
  theme: Theme;
  /** 이 날까지 보관한다 */
  keepUntil: DateString;
  createdAt: string;
} & (
  | {
      kind: 'calendar';
      startDate: DateString;
      endDate: DateString;
      timezone: string;
      today: DateString;
      days: EditDay[];
      gift: GiftContent | null;
    }
  | {
      kind: 'single';
      card: CardContent;
    }
);

/** 쓰기 화면에서 서버로 보내는 사진. 저장소에 이미 올린 파일을 가리킨다 */
export type PhotoInput = {
  key: string;
  width: number;
  height: number;
};

export type CardInput = {
  title: string;
  letter: string;
  photos: PhotoInput[];
  song: Song | null;
  cardDate: DateString | null;
};

export type GiftInput = {
  letter: string;
  photos: PhotoInput[];
};

export type CreateCalendarInput = {
  theme: Theme;
  startDate: DateString;
  endDate: DateString;
  timezone: string;
};

/** 서버 함수가 돌려주는 결과. 실패하면 사람에게 보여 줄 문장이 들어 있다 */
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
