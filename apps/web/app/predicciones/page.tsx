import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PredictionsView } from '@/components/predictions/predictions-view';
import { LoadingBlock } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Predicciones',
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Cargando Predicciones…" />}>
      <PredictionsView />
    </Suspense>
  );
}
