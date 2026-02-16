import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { CHART_COLORS, CHART_TOOLTIP_STYLE, truncateSprintName } from '@/lib/chart-utils';
import { ChartCard } from './ChartCard';
import type { VelocityDataPoint } from '@/hooks/useDashboardData';

interface VelocityChartProps {
  data: VelocityDataPoint[];
}

export function VelocityChart({ data }: VelocityChartProps) {
  if (data.length === 0) {
    return (
      <ChartCard title="Velocity — Completion Rate">
        <p className="py-8 text-center text-sm text-gray-400">No sprint data yet.</p>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Velocity — Completion Rate">
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <defs>
            <linearGradient id="velocityGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.3} />
              <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis
            dataKey="name"
            tickFormatter={(v: string) => truncateSprintName(v, 8)}
            tick={{ fontSize: 11 }}
          />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
          <Tooltip {...CHART_TOOLTIP_STYLE} formatter={(v: number | string | undefined) => [`${v ?? 0}%`, 'Completion Rate']} />
          <Area
            type="monotone"
            dataKey="completionRate"
            stroke={CHART_COLORS.primary}
            fill="url(#velocityGrad)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
