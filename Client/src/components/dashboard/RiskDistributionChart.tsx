import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { RISK_TYPE_COLORS, CHART_TOOLTIP_STYLE } from '@/lib/chart-utils';
import { ChartCard } from './ChartCard';
import type { RiskDistItem } from '@/hooks/useDashboardData';

interface RiskDistributionChartProps {
  data: RiskDistItem[];
}

const FALLBACK_COLORS = ['#ef4444', '#f97316', '#eab308', '#8b5cf6', '#6b7280'];

export function RiskDistributionChart({ data }: RiskDistributionChartProps) {
  if (data.length === 0) {
    return (
      <ChartCard title="Risk Distribution (Latest Sprint)">
        <p className="py-8 text-center text-sm text-gray-400">No risks detected.</p>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Risk Distribution (Latest Sprint)">
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={90}
            innerRadius={45}
            paddingAngle={3}
            label={({ name, value }: { name?: string; value?: number }) => `${name ?? ''}: ${value ?? 0}`}
            labelLine={false}
          >
            {data.map((entry, i) => (
              <Cell
                key={entry.type}
                fill={RISK_TYPE_COLORS[entry.type] ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip {...CHART_TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
