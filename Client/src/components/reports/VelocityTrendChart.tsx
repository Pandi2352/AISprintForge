import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { CHART_COLORS, CHART_TOOLTIP_STYLE, truncateSprintName } from '@/lib/chart-utils';
import { ChartCard } from '@/components/dashboard/ChartCard';
import type { SprintTrend } from '@/services/analytics.service';

interface VelocityTrendChartProps {
  data: SprintTrend[];
}

export function VelocityTrendChart({ data }: VelocityTrendChartProps) {
  if (data.length === 0) {
    return (
      <ChartCard title="Velocity Trend">
        <p className="py-8 text-center text-sm text-gray-400">No data.</p>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Velocity Trend">
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis
            dataKey="name"
            tickFormatter={(v: string) => truncateSprintName(v, 8)}
            tick={{ fontSize: 11 }}
          />
          <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
          <Tooltip {...CHART_TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="velocity"
            stroke={CHART_COLORS.primary}
            strokeWidth={2}
            dot={{ r: 3 }}
            name="Velocity (items/day)"
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="completionRate"
            stroke={CHART_COLORS.success}
            strokeWidth={2}
            dot={{ r: 3 }}
            name="Completion Rate %"
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
