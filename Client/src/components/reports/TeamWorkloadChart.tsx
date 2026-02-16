import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { CHART_COLORS, CHART_TOOLTIP_STYLE } from '@/lib/chart-utils';
import { ChartCard } from '@/components/dashboard/ChartCard';
import type { TeamMember } from '@/services/analytics.service';

interface TeamWorkloadChartProps {
  data: TeamMember[];
}

export function TeamWorkloadChart({ data }: TeamWorkloadChartProps) {
  if (data.length === 0) {
    return (
      <ChartCard title="Team Workload Distribution">
        <p className="py-8 text-center text-sm text-gray-400">No team data.</p>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="Team Workload Distribution">
      <ResponsiveContainer width="100%" height={Math.max(200, data.length * 45)}>
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 80 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="assignee"
            tick={{ fontSize: 11 }}
            width={70}
          />
          <Tooltip {...CHART_TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="completed" fill={CHART_COLORS.success} name="Completed" stackId="a" radius={[0, 0, 0, 0]} />
          <Bar dataKey="carryover" fill={CHART_COLORS.warning} name="Carryover" stackId="a" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
