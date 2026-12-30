import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ExplorerView } from '@/components/explorer/explorer-view';
import { LoadingBlock } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Explorador de fútbol',
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Cargando explorador…" />}>
      <ExplorerView />
    </Suspense>
  );
}
