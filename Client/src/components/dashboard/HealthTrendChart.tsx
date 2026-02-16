import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { CHART_COLORS, CHART_TOOLTIP_STYLE, truncateSprintName } from '@/lib/chart-utils';
import { ChartCard } from './ChartCard';
import type { HealthTrendPoint } from '@/hooks/useDashboardData';

interface HealthTrendChartProps {
  data: HealthTrendPoint[];
}

export function HealthTrendChart({ data }: HealthTrendChartProps) {
  if (data.length === 0) {
    return (
      <ChartCard title="Health Score & Risk Trend">
        <p className="py-8 text-center text-sm text-gray-400">No data yet.</p>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Health Score & Risk Trend">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis
            dataKey="name"
            tickFormatter={(v: string) => truncateSprintName(v, 8)}
            tick={{ fontSize: 11 }}
          />
          <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 11 }} />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
          <Tooltip {...CHART_TOOLTIP_STYLE} />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="healthScore"
            stroke={CHART_COLORS.success}
            strokeWidth={2}
            dot={{ r: 3 }}
            name="Health Score"
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="riskCount"
            stroke={CHART_COLORS.danger}
            strokeWidth={2}
            dot={{ r: 3 }}
            name="Risk Count"
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
