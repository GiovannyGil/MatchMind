import { Construction } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';

interface ModulePlaceholderProps {
  title: string;
  description: string;
}

export function ModulePlaceholder({ title, description }: ModulePlaceholderProps) {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-text-secondary">{description}</p>
      </header>

      <section className="rounded-xl border border-border bg-surface p-6">
        <EmptyState
          icon={Construction}
          title="Módulo en preparación"
          description="Este espacio está reservado en la navegación. Se implementará cuando existan datos y contratos del módulo correspondiente."
        />
      </section>
    </div>
  );
}
