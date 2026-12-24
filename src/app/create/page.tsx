import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CreateFlow } from '@/components/editor/CreateFlow';
import { PaperPage } from '@/components/ui/shell';

export const metadata: Metadata = { title: '만들기 · 겨울우체국' };

export default function CreatePage() {
  return (
    <Suspense fallback={<PaperPage>{null}</PaperPage>}>
      <CreateFlow />
    </Suspense>
  );
}
