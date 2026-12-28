import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MatchCenterView } from '@/components/match-center/match-center-view';
import { LoadingBlock } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Partidos',
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Cargando Match Center…" />}>
      <MatchCenterView />
    </Suspense>
  );
}
