import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TeamsView } from '@/components/teams/teams-view';
import { LoadingBlock } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Equipos',
};

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Cargando Equipos…" />}>
      <TeamsView />
    </Suspense>
  );
}
