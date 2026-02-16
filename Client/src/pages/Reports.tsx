import { useEffect, useState } from 'react';
import { Download, BarChart3 } from 'lucide-react';
import { getSelectedIntegrationProject } from '@/lib';
import { analyticsService } from '@/services';
import type { SprintTrend, RiskAnalytics, TeamMember } from '@/services/analytics.service';
import { InvalidProjectState } from '@/components/common';
import {
  SprintComparisonTable,
  VelocityTrendChart,
  RiskHeatmap,
  TeamWorkloadChart,
} from '@/components/reports';

function exportCSV(data: SprintTrend[]) {
  const headers = ['Sprint', 'Start Date', 'End Date', 'Status', 'Total Items', 'Completed', 'Carryover', 'Completion Rate %', 'Velocity', 'Health Score', 'Risk Count'];
  const rows = data.map((s) => [
    s.name,
    s.startDate,
    s.endDate,
    s.status,
    s.totalItems,
    s.completedItems,
    s.carryoverItems,
    s.completionRate,
    s.velocity,
    s.healthScore,
    s.riskCount,
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sprint-report-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function Reports() {
  const [trends, setTrends] = useState<SprintTrend[]>([]);
  const [riskData, setRiskData] = useState<RiskAnalytics>({ byType: {}, bySeverity: {}, timeline: [] });
  const [teamData, setTeamData] = useState<TeamMember[]>([]);
  const [comparison, setComparison] = useState<SprintTrend[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      const project = getSelectedIntegrationProject();
      if (!project) {
        setIsLoading(false);
        setError('No project selected. Select a project from Repos first.');
        return;
      }

      const fullName = project.project.fullName;
      if (!fullName) {
        setIsLoading(false);
        setError('Invalid project format.');
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const [trendsRes, riskRes, teamRes, compRes] = await Promise.all([
          analyticsService.getSprintTrendsByFullName(fullName, 10),
          analyticsService.getRiskAnalyticsByFullName(fullName),
          analyticsService.getTeamAnalyticsByFullName(fullName),
          analyticsService.getSprintComparisonByFullName(fullName),
        ]);

        setTrends(trendsRes.data);
        setRiskData(riskRes.data);
        setTeamData(teamRes.data);
        setComparison(compRes.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load reports');
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    if (error === 'Invalid project format.') {
      return (
        <div className="py-12">
          <h1 className="text-3xl font-bold text-gray-900">Reports &amp; Analytics</h1>
          <InvalidProjectState returnTo="reports" />
        </div>
      );
    }

    return (
      <div className="py-12">
        <h1 className="text-3xl font-bold text-gray-900">Reports &amp; Analytics</h1>
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="py-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BarChart3 className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-bold text-gray-900">Reports &amp; Analytics</h1>
        </div>
        <button
          onClick={() => exportCSV(comparison)}
          disabled={comparison.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Sprint Comparison Table */}
      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Sprint Comparison</h2>
        <SprintComparisonTable data={comparison} />
      </section>

      {/* Charts Row */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <VelocityTrendChart data={trends} />
        <RiskHeatmap data={riskData} />
      </div>

      {/* Team Workload */}
      <div className="mt-8">
        <TeamWorkloadChart data={teamData} />
      </div>
    </div>
  );
}
