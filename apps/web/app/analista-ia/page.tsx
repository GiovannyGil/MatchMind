import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AiAnalystView } from '@/components/ai/ai-analyst-view';
import { LoadingBlock } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Analista IA',
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Cargando Analista IA…" />}>
      <AiAnalystView />
    </Suspense>
  );
}
