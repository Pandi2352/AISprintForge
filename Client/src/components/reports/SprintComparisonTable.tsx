import { useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { cn } from '@/utils';
import { formatDate } from '@/lib';
import type { SprintTrend } from '@/services/analytics.service';

interface SprintComparisonTableProps {
  data: SprintTrend[];
}

type SortKey = 'name' | 'completionRate' | 'healthScore' | 'velocity' | 'riskCount' | 'totalItems';

function healthCellClass(score: number) {
  if (score >= 80) return 'text-green-700 bg-green-50';
  if (score >= 60) return 'text-yellow-700 bg-yellow-50';
  return 'text-red-700 bg-red-50';
}

function riskCellClass(count: number) {
  if (count === 0) return 'text-green-700 bg-green-50';
  if (count <= 2) return 'text-yellow-700 bg-yellow-50';
  return 'text-red-700 bg-red-50';
}

function SortHeader({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <th
      className="cursor-pointer px-4 py-3 font-medium text-gray-600 select-none"
      onClick={onClick}
    >
      <div className="flex items-center gap-1">
        {label}
        <ArrowUpDown className="h-3 w-3 text-gray-400" />
      </div>
    </th>
  );
}

export function SprintComparisonTable({ data }: SprintComparisonTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);

  const sorted = [...data].sort((a, b) => {
    const aVal = a[sortKey];
    const bVal = b[sortKey];
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return sortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  if (data.length === 0) {
    return <p className="text-sm text-gray-400">No sprint data available.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-gray-200 bg-gray-50">
          <tr>
            <SortHeader label="Sprint" onClick={() => toggleSort('name')} />
            <th className="px-4 py-3 font-medium text-gray-600">Dates</th>
            <SortHeader label="Items" onClick={() => toggleSort('totalItems')} />
            <SortHeader label="Completion" onClick={() => toggleSort('completionRate')} />
            <SortHeader label="Velocity" onClick={() => toggleSort('velocity')} />
            <SortHeader label="Health" onClick={() => toggleSort('healthScore')} />
            <SortHeader label="Risks" onClick={() => toggleSort('riskCount')} />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {sorted.map((s) => (
            <tr key={s.sprintId} className="hover:bg-gray-50">
              <td className="px-4 py-3 font-medium text-gray-900">{s.name}</td>
              <td className="px-4 py-3 text-xs text-gray-500">
                {formatDate(s.startDate)} — {formatDate(s.endDate)}
              </td>
              <td className="px-4 py-3">
                {s.completedItems}/{s.totalItems}
                {s.carryoverItems > 0 && (
                  <span className="ml-1 text-xs text-amber-600">({s.carryoverItems} carry)</span>
                )}
              </td>
              <td className="px-4 py-3">{s.completionRate}%</td>
              <td className="px-4 py-3">{s.velocity}/day</td>
              <td className="px-4 py-3">
                <span className={cn('rounded px-2 py-0.5 text-xs font-semibold', healthCellClass(s.healthScore))}>
                  {s.healthScore}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className={cn('rounded px-2 py-0.5 text-xs font-semibold', riskCellClass(s.riskCount))}>
                  {s.riskCount}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
