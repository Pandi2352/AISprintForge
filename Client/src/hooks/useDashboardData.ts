import { useEffect, useState } from 'react';
import { sprintService } from '@/services';
import { getSelectedIntegrationProject } from '@/lib';
import type { SprintDetail } from '@/types';

export interface VelocityDataPoint {
  name: string;
  completionRate: number;
  totalItems: number;
  completedItems: number;
}

export interface HealthTrendPoint {
  name: string;
  healthScore: number;
  riskCount: number;
}

export interface RiskDistItem {
  name: string;
  value: number;
  type: string;
}

export interface DashboardStats {
  totalSprints: number;
  avgHealth: number;
  totalDelivered: number;
  activeRisks: number;
}

export interface DashboardData {
  stats: DashboardStats;
  velocityData: VelocityDataPoint[];
  healthTrend: HealthTrendPoint[];
  riskDistribution: RiskDistItem[];
  recentActivity: Array<{ id: string; message: string; time: string }>;
  isLoading: boolean;
  error: string;
  projectName: string;
}

const RISK_TYPE_LABELS: Record<string, string> = {
  high_carryover: 'High Carryover',
  long_running_issue: 'Long-running Issue',
  late_merge: 'Late Merge',
  blocked_items: 'Blocked Items',
  inactive_issue: 'Inactive Issue',
};

export function useDashboardData(): DashboardData {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState<DashboardStats>({
    totalSprints: 0,
    avgHealth: 0,
    totalDelivered: 0,
    activeRisks: 0,
  });
  const [velocityData, setVelocityData] = useState<VelocityDataPoint[]>([]);
  const [healthTrend, setHealthTrend] = useState<HealthTrendPoint[]>([]);
  const [riskDistribution, setRiskDistribution] = useState<RiskDistItem[]>([]);
  const [recentActivity, setRecentActivity] = useState<DashboardData['recentActivity']>([]);
  const [projectName, setProjectName] = useState('');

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

      setProjectName(fullName);
      setIsLoading(true);
      setError('');

      try {
        const listRes = await sprintService.listByFullName(fullName);
        const sprints = listRes.data;

        if (sprints.length === 0) {
          setIsLoading(false);
          setError('No sprints found for this project.');
          return;
        }

        // Fetch details for up to 10 most recent sprints
        const recentSprints = sprints.slice(0, 10);
        const details: SprintDetail[] = [];

        for (const s of recentSprints) {
          try {
            const res = await sprintService.getDetailByFullName(fullName, s.id);
            if (res.data) details.push(res.data);
          } catch {
            // skip failed detail fetches
          }
        }

        // Build velocity data (oldest first for chart)
        const velocity: VelocityDataPoint[] = [...details].reverse().map((d) => ({
          name: d.name,
          completionRate: d.totalItems > 0 ? Math.round((d.completedItems / d.totalItems) * 100) : 0,
          totalItems: d.totalItems,
          completedItems: d.completedItems,
        }));
        setVelocityData(velocity);

        // Build health trend (oldest first)
        const trend: HealthTrendPoint[] = [...details].reverse().map((d) => ({
          name: d.name,
          healthScore: d.healthScore,
          riskCount: d.risks?.length ?? 0,
        }));
        setHealthTrend(trend);

        // Risk distribution from latest sprint
        const latest = details[0];
        const riskCounts: Record<string, number> = {};
        for (const risk of latest?.risks ?? []) {
          riskCounts[risk.type] = (riskCounts[risk.type] ?? 0) + 1;
        }
        const dist: RiskDistItem[] = Object.entries(riskCounts).map(([type, count]) => ({
          name: RISK_TYPE_LABELS[type] ?? type,
          value: count,
          type,
        }));
        setRiskDistribution(dist);

        // Stats
        const totalDelivered = details.reduce((sum, d) => sum + d.completedItems, 0);
        const avgHealth = details.length > 0
          ? Math.round(details.reduce((sum, d) => sum + d.healthScore, 0) / details.length)
          : 0;
        const activeRisks = latest?.risks?.length ?? 0;

        setStats({
          totalSprints: sprints.length,
          avgHealth,
          totalDelivered,
          activeRisks,
        });

        // Recent activity from sprint data
        const activity = details.slice(0, 5).map((d) => ({
          id: d.id,
          message: `Sprint "${d.name}" — ${d.completedItems}/${d.totalItems} items, health ${d.healthScore}`,
          time: d.endDate,
        }));
        setRecentActivity(activity);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, []);

  return { stats, velocityData, healthTrend, riskDistribution, recentActivity, isLoading, error, projectName };
}
