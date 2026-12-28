import type { Metadata } from 'next';
import { ModelLabView } from '@/components/model-lab/model-lab-view';

export const metadata: Metadata = {
  title: 'Laboratorio de modelos',
};

export default function Page() {
  return <ModelLabView />;
}
