import { useId } from 'react';

interface InvalidProjectStateProps {
  returnTo?: string;
}

export function InvalidProjectState({ returnTo = 'dashboard' }: InvalidProjectStateProps) {
  const gradientId = useId();
  const panelGradientId = useId();

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-sky-50 shadow-sm">
      <div className="grid items-center gap-8 p-8 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="inline-flex rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-sky-700">
            Project Setup
          </p>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">Invalid project format</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
            The selected repository is missing the expected <span className="font-medium text-slate-800">owner/repo</span> format.
            Open <span className="font-medium text-slate-800">Repos</span>, select a valid project, and return to {returnTo}.
          </p>
        </div>

        <div className="mx-auto w-full max-w-sm">
          <svg viewBox="0 0 520 360" role="img" aria-label="Invalid project format illustration" className="h-auto w-full">
            <defs>
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="100%" stopColor="#EEF2FF" />
              </linearGradient>
              <linearGradient id={panelGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
            </defs>

            <rect x="20" y="24" width="480" height="312" rx="24" fill={`url(#${gradientId})`} />
            <rect x="62" y="68" width="396" height="220" rx="18" fill="#FFFFFF" stroke="#DDE6F1" strokeWidth="2" />
            <rect x="62" y="68" width="396" height="46" rx="18" fill={`url(#${panelGradientId})`} />
            <circle cx="92" cy="91" r="7" fill="#BFDBFE" />
            <circle cx="118" cy="91" r="7" fill="#DBEAFE" />
            <circle cx="144" cy="91" r="7" fill="#EFF6FF" />

            <rect x="92" y="140" width="168" height="16" rx="8" fill="#E2E8F0" />
            <rect x="92" y="168" width="132" height="12" rx="6" fill="#E2E8F0" />
            <rect x="92" y="194" width="194" height="12" rx="6" fill="#E2E8F0" />

            <rect x="314" y="136" width="114" height="114" rx="18" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
            <path d="M371 165v40" stroke="#0EA5E9" strokeWidth="11" strokeLinecap="round" />
            <circle cx="371" cy="220" r="8" fill="#0EA5E9" />

            <path
              d="M82 300c38-14 69-14 107 0s68 14 106 0 69-14 107 0"
              fill="none"
              stroke="#7DD3FC"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.9"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
