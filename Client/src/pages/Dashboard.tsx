import { Layers, Heart, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { InvalidProjectState } from '@/components/common';
import {
  StatsCard,
  VelocityChart,
  HealthTrendChart,
  RiskDistributionChart,
  ActivityFeed,
  QuickActions,
} from '@/components/dashboard';

export function Dashboard() {
  const { stats, velocityData, healthTrend, riskDistribution, recentActivity, isLoading, error, projectName } =
    useDashboardData();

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
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <InvalidProjectState returnTo="dashboard" />
        </div>
      );
    }

    return (
      <div className="py-12">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        {projectName && (
          <p className="mt-1 text-sm text-gray-500">
            Project: <span className="font-medium text-gray-700">{projectName}</span>
          </p>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard icon={Layers} label="Total Sprints" value={stats.totalSprints} />
        <StatsCard icon={Heart} label="Avg Health" value={stats.avgHealth} iconColor="text-green-500" />
        <StatsCard icon={CheckCircle2} label="Items Delivered" value={stats.totalDelivered} iconColor="text-indigo-500" />
        <StatsCard icon={ShieldAlert} label="Active Risks" value={stats.activeRisks} iconColor="text-red-500" />
      </div>

      {/* Charts Row 1 */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <VelocityChart data={velocityData} />
        <HealthTrendChart data={healthTrend} />
      </div>

      {/* Charts Row 2 */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <RiskDistributionChart data={riskDistribution} />
        <ActivityFeed items={recentActivity} />
      </div>

      {/* Quick Actions */}
      <div className="mt-6">
        <QuickActions />
      </div>
    </div>
  );
}
