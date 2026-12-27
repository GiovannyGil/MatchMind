export function PitchDiagram() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-background">
      <svg
        viewBox="0 0 240 160"
        role="img"
        aria-label="Esquema de cancha de fútbol"
        className="h-full w-full"
      >
        <g
          fill="none"
          stroke="#263442"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="16" y="12" width="208" height="136" rx="2" />
          <line x1="120" y1="12" x2="120" y2="148" />
          <circle cx="120" cy="80" r="22" />
          <rect x="16" y="46" width="34" height="68" />
          <rect x="190" y="46" width="34" height="68" />
          <rect x="16" y="62" width="12" height="36" />
          <rect x="212" y="62" width="12" height="36" />
          <path d="M 16 22 A 12 12 0 0 1 28 12" />
          <path d="M 224 12 A 12 12 0 0 1 236 24" />
          <path d="M 236 136 A 12 12 0 0 1 224 148" />
          <path d="M 28 148 A 12 12 0 0 1 16 136" />
        </g>
        <circle cx="120" cy="80" r="3" fill="#05D12E" />
        <circle cx="176" cy="58" r="2.5" fill="none" stroke="#05D194" strokeWidth="1.25" />
        <circle cx="66" cy="104" r="2.5" fill="none" stroke="#05D194" strokeWidth="1.25" />
      </svg>
    </div>
  );
}
