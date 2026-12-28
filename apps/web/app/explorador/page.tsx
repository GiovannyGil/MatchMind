import type { Metadata } from 'next';
import { ExplorerView } from '@/components/explorer/explorer-view';

export const metadata: Metadata = {
  title: 'Explorador de fútbol',
};

export default function Page() {
  return <ExplorerView />;
}
