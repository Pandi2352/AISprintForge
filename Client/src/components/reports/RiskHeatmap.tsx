import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { RISK_TYPE_COLORS, CHART_TOOLTIP_STYLE, truncateSprintName } from '@/lib/chart-utils';
import type { RiskAnalytics } from '@/services/analytics.service';

interface RiskHeatmapProps {
  data: RiskAnalytics;
}

const RISK_TYPE_LABELS: Record<string, string> = {
  high_carryover: 'High Carryover',
  long_running_issue: 'Long-running Issue',
  late_merge: 'Late Merge',
  blocked_items: 'Blocked Items',
  inactive_issue: 'Inactive Issue',
};

const FALLBACK_COLORS = ['#ef4444', '#f97316', '#eab308', '#8b5cf6', '#6b7280'];

export function RiskHeatmap({ data }: RiskHeatmapProps) {
  const typeEntries = Object.entries(data.byType).map(([type, count]) => ({
    name: RISK_TYPE_LABELS[type] ?? type,
    value: count,
    type,
  }));

  const hasData = typeEntries.length > 0 || data.timeline.length > 0;

  if (!hasData) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold text-gray-700">Risk Analysis</h3>
        <p className="py-8 text-center text-sm text-gray-400">No risk data.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">Risk Analysis</h3>
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Pie: by type */}
        {typeEntries.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-medium text-gray-500">By Type</p>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={typeEntries}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={40}
                  paddingAngle={3}
                >
                  {typeEntries.map((entry, i) => (
                    <Cell
                      key={entry.type}
                      fill={RISK_TYPE_COLORS[entry.type] ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip {...CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Bar: frequency over time */}
        {data.timeline.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-medium text-gray-500">Frequency Over Time</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.timeline} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis
                  dataKey="sprintName"
                  tickFormatter={(v: string) => truncateSprintName(v, 6)}
                  tick={{ fontSize: 10 }}
                />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip {...CHART_TOOLTIP_STYLE} />
                <Bar dataKey="riskCount" fill="#ef4444" radius={[4, 4, 0, 0]} name="Risks" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
