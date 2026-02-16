export type IntegrationStatus = 'connected' | 'not-connected' | 're-auth-required';
export type IntegrationBadge = 'POPULAR' | 'BETA';
export type Category = 'All Connectors' | 'Version Control';

export interface Integration {
  id: string;
  name: string;
  description: string;
  iconBg: string;
  category: Category | string;
  status: IntegrationStatus;
  badge?: IntegrationBadge;
}

export const categories: Category[] = [
  'All Connectors',
  'Version Control',
];

export const integrations: Integration[] = [
  {
    id: 'github',
    name: 'GitHub',
    description: 'Sync repositories, track pull requests, issues, and commits directly within your SprintForge workspace.',
    iconBg: 'bg-gray-900',
    category: 'Version Control',
    status: 'connected',
    badge: 'POPULAR',
  },
  {
    id: 'gitlab',
    name: 'GitLab',
    description: 'End-to-end DevOps integration for issue tracking, merge requests, and CI/CD pipelines.',
    iconBg: 'bg-orange-600',
    category: 'Version Control',
    status: 're-auth-required',
  },
];
