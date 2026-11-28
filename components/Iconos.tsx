type P = { className?: string };
const base = (className = "h-6 w-6") => ({
  className,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const IconoMic = ({ className }: P) => (
  <svg {...base(className)}>
    <rect x="9" y="2" width="6" height="12" rx="3" />
    <path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" />
  </svg>
);
export const IconoStop = ({ className }: P) => (
  <svg {...base(className)}>
    <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
  </svg>
);
export const IconoGrafico = ({ className }: P) => (
  <svg {...base(className)}>
    <path d="M3 3v18h18" />
    <rect x="7" y="12" width="3" height="6" />
    <rect x="12" y="8" width="3" height="10" />
    <rect x="17" y="5" width="3" height="13" />
  </svg>
);
export const IconoDoc = ({ className }: P) => (
  <svg {...base(className)}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6M8 13h8M8 17h5" />
  </svg>
);
export const IconoLista = ({ className }: P) => (
  <svg {...base(className)}>
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </svg>
);
export const IconoCheck = ({ className }: P) => (
  <svg {...base(className)}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);
export const IconoX = ({ className }: P) => (
  <svg {...base(className)}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);
export const IconoImprimir = ({ className }: P) => (
  <svg {...base(className)}>
    <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);
export const IconoUva = ({ className }: P) => (
  <svg className={className ?? "h-7 w-7"} viewBox="0 0 32 32" aria-hidden>
    <path d="M17 3c2 0 4 1 5 3-2 0-4 0-5 2" stroke="#3a7a31" strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M16 4v4" stroke="#5a3b1a" strokeWidth="2" strokeLinecap="round" />
    {[
      [11, 11], [17, 11], [23, 11], [14, 16.5], [20, 16.5], [11, 22] , [17, 22], [14, 27],
    ].slice(0, 8).map(([cx, cy], i) => (
      <circle key={i} cx={cx} cy={cy} r="3.6" fill={i % 2 ? "#8f2352" : "#731a42"} />
    ))}
  </svg>
);
