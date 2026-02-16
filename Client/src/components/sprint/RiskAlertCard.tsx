import { AlertTriangle, AlertCircle, Info, ShieldAlert } from 'lucide-react';
import type { RiskAlert, RiskSeverity } from '@/types';

interface RiskAlertCardProps {
  risk: RiskAlert;
}

const severityConfig: Record<RiskSeverity, { border: string; bg: string; icon: typeof AlertTriangle; iconColor: string }> = {
  critical: { border: 'border-l-red-600', bg: 'bg-red-50', icon: ShieldAlert, iconColor: 'text-red-600' },
  high: { border: 'border-l-orange-500', bg: 'bg-orange-50', icon: AlertTriangle, iconColor: 'text-orange-500' },
  medium: { border: 'border-l-yellow-500', bg: 'bg-yellow-50', icon: AlertCircle, iconColor: 'text-yellow-500' },
  low: { border: 'border-l-blue-400', bg: 'bg-blue-50', icon: Info, iconColor: 'text-blue-400' },
};

export function RiskAlertCard({ risk }: RiskAlertCardProps) {
  const config = severityConfig[risk.severity];
  const Icon = config.icon;

  return (
    <div className={`rounded-lg border border-gray-200 border-l-4 ${config.border} ${config.bg} p-4`}>
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconColor}`} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-gray-900">{risk.title}</h4>
            <span className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-500">
              {risk.severity}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-600">{risk.description}</p>
        </div>
      </div>
    </div>
  );
}
