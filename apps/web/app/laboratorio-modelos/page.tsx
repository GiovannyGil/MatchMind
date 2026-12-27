import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/layout/module-placeholder';
import { navItems } from '@/lib/navigation';

const item = navItems.find((entry) => entry.href === '/laboratorio-modelos');

export const metadata: Metadata = {
  title: item?.label ?? 'Módulo',
};

export default function Page() {
  return (
    <ModulePlaceholder title={item?.label ?? 'Módulo'} description={item?.description ?? ''} />
  );
}
