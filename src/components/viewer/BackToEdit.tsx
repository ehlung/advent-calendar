'use client';

// 만든 사람에게만 보이는 "편집으로".
// 편집 화면의 "미리 보기"나 "받는 사람 화면 보기"로 전달 링크에 들어오면 돌아갈 길이 없어서 둔다.
// 이 브라우저의 "이 기기에서 만든 것"(src/lib/mine.ts)에 같은 전달 링크가 있을 때만 보이므로, 받는 사람에게는 보이지 않는다.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { CSSProperties } from 'react';
import { BackIcon } from '@/components/ui/icons';
import { useMine } from '@/lib/mine';
import { FONT } from '@/themes/tokens';

/** 지금 보는 전달 링크(/c/[viewId])를 이 기기에서 만들었으면 그 수정용 주소, 아니면 null */
export function useEditHref(): string | null {
  const viewId = usePathname().split('/')[2];
  const mine = useMine().find((m) => m.viewId === viewId);
  return mine ? `/edit/${mine.editId}` : null;
}

export function BackToEdit({ href, style }: { href: string; style?: CSSProperties }) {
  return (
    <Link href={href} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 44, flexShrink: 0, color: 'inherit', fontFamily: FONT.dodum, fontSize: 15, lineHeight: '22px', textDecoration: 'none', ...style }}>
      <BackIcon />
      편집으로
    </Link>
  );
}
