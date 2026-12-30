import { Construction } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Panel } from '@/components/ui/panel';

interface ModulePlaceholderProps {
  title: string;
  description: string;
}

export function ModulePlaceholder({ title, description }: ModulePlaceholderProps) {
  return (
    <div className="space-y-8">
      <PageHeader title={title} description={description} />

      <Panel>
        <EmptyState
          icon={Construction}
          title="Módulo en preparación"
          description="Este espacio está reservado en la navegación. Se implementará cuando existan datos y contratos del módulo correspondiente."
        />
      </Panel>
    </div>
  );
}
