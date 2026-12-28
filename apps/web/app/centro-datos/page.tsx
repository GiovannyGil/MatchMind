import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DataCenterView } from '@/components/data-center/data-center-view';
import { LoadingBlock } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Centro de datos',
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Cargando Centro de datos…" />}>
      <DataCenterView />
    </Suspense>
  );
}
