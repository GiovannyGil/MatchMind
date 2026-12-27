import {
  Activity,
  BarChart3,
  BrainCircuit,
  CalendarDays,
  Database,
  FlaskConical,
  LayoutDashboard,
  Shield,
  Swords,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = [
  {
    label: 'General',
    items: [
      {
        href: '/',
        label: 'Resumen',
        icon: LayoutDashboard,
        description: 'Estado general de la plataforma.',
      },
    ],
  },
  {
    label: 'Explorar',
    items: [
      {
        href: '/explorador',
        label: 'Explorador de fútbol',
        icon: BarChart3,
        description:
          'Competiciones, temporadas, equipos, jugadores, tablas, calendarios y resultados.',
      },
      {
        href: '/partidos',
        label: 'Partidos',
        icon: CalendarDays,
        description:
          'Match Center: contexto del encuentro, forma, bajas, alineaciones, estadísticas y predicciones.',
      },
      {
        href: '/equipos',
        label: 'Equipos',
        icon: Shield,
        description:
          'Team Intelligence: perfil, forma reciente, rendimiento local/visitante y tendencias.',
      },
      {
        href: '/jugadores',
        label: 'Jugadores',
        icon: Users,
        description:
          'Player Intelligence: perfil, minutos, rendimiento por posición y disponibilidad.',
      },
    ],
  },
  {
    label: 'Inteligencia',
    items: [
      {
        href: '/predicciones',
        label: 'Predicciones',
        icon: Activity,
        description:
          'Probabilidades estimadas, distribuciones de marcador, simulaciones y calidad de datos.',
      },
      {
        href: '/simulador-alineaciones',
        label: 'Simulador de alineaciones',
        icon: Swords,
        description: 'Comparación de escenarios de alineación y ausencias hipotéticas.',
      },
      {
        href: '/laboratorio-modelos',
        label: 'Laboratorio de modelos',
        icon: FlaskConical,
        description: 'Modelos, versiones, calibración, backtesting y evaluación temporal.',
      },
      {
        href: '/analista-ia',
        label: 'Analista IA',
        icon: BrainCircuit,
        description:
          'Explicaciones y consultas en lenguaje natural con un LLM local opcional. Los cálculos siempre provienen del motor estadístico.',
      },
    ],
  },
  {
    label: 'Datos',
    items: [
      {
        href: '/centro-datos',
        label: 'Centro de datos',
        icon: Database,
        description: 'Proveedores, importaciones, trazabilidad, calidad y cobertura de datos.',
      },
    ],
  },
];

export const navItems: NavItem[] = navigation.flatMap((group) => group.items);
