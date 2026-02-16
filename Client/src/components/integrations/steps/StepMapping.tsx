import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, ChevronDown, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { StepIndicator } from './StepIndicator';
import { Button, Loading } from '@/components/common';
import { integrationService } from '@/services';
import type { IntegrationMapping as IntegrationMappingModel } from '@/types/integration';

interface Props {
  provider: string;
  providerName: string;
  integrationId?: string;
  onBack: () => void;
  onNext: () => void;
}

const mappingTargets = [
  'Type: Defect',
  'Type: Enhancement',
  'Type: Task',
  'Status: Todo',
  'Status: Doing',
  'Status: Done',
  'Status: Blocked',
  'Metric: Estimate',
];

function mappingColor(sourceLabel: string) {
  const value = sourceLabel.toLowerCase();
  if (value.includes('bug') || value.includes('defect')) {
    return 'bg-red-500';
  }
  if (value.includes('feature') || value.includes('enhancement')) {
    return 'bg-green-500';
  }
  if (value.includes('progress') || value.includes('doing')) {
    return 'bg-blue-500';
  }
  return 'bg-purple-500';
}

export function StepMapping({ provider, providerName, integrationId, onBack, onNext }: Props) {
  const [mappings, setMappings] = useState<IntegrationMappingModel[]>([]);
  const [sourceLabels, setSourceLabels] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRescanning, setIsRescanning] = useState(false);
  const [error, setError] = useState('');

  const [newSourceLabel, setNewSourceLabel] = useState('');
  const [newSourceType, setNewSourceType] = useState(
    'repository/labels',
  );
  const [newTarget, setNewTarget] = useState('Type: Task');

  useEffect(() => {
    const loadMappings = async () => {
      if (!integrationId) {
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const [mappingResponse, labelsResponse] = await Promise.all([
          integrationService.listMappings(integrationId),
          integrationService.listSourceLabels(integrationId),
        ]);

        setSourceLabels(labelsResponse.data);

        if (mappingResponse.data.length === 0) {
          const autoDetected = await integrationService.autoDetectMappings(integrationId);
          setMappings(autoDetected.data);
        } else {
          setMappings(mappingResponse.data);
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load mappings');
      } finally {
        setIsLoading(false);
      }
    };

    void loadMappings();
  }, [integrationId]);

  const refreshMappings = async () => {
    if (!integrationId || isRescanning) {
      return;
    }

    setIsRescanning(true);
    setError('');

    try {
      const response = await integrationService.autoDetectMappings(integrationId);
      setMappings(response.data);
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : 'Rescan failed');
    } finally {
      setIsRescanning(false);
    }
  };

  const updateMappingTarget = async (mapping: IntegrationMappingModel, sprintForgeType: string) => {
    if (!integrationId) {
      return;
    }

    const previous = mappings;
    setMappings((current) =>
      current.map((item) =>
        item.id === mapping.id ? { ...item, sprintForgeType, isAutoDetected: false } : item,
      ),
    );

    try {
      await integrationService.updateMapping(integrationId, mapping.id, { sprintForgeType });
    } catch {
      setMappings(previous);
      setError('Failed to update mapping');
    }
  };

  const addManualMapping = async () => {
    if (!integrationId) {
      return;
    }

    if (!newSourceLabel.trim()) {
      setError('Source label is required for manual mapping');
      return;
    }

    setError('');

    try {
      const response = await integrationService.createMapping(integrationId, {
        sourceLabel: newSourceLabel.trim(),
        sourceType: newSourceType,
        sprintForgeType: newTarget,
        description: `Manual mapping for ${newSourceLabel.trim()}`,
      });

      setMappings((current) => [response.data, ...current]);
      setNewSourceLabel('');
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Failed to create mapping');
    }
  };

  const deleteMapping = async (mappingId: string) => {
    if (!integrationId) {
      return;
    }

    const previous = mappings;
    setMappings((current) => current.filter((item) => item.id !== mappingId));

    try {
      await integrationService.deleteMapping(integrationId, mappingId);
    } catch {
      setMappings(previous);
      setError('Failed to delete mapping');
    }
  };

  const handleContinue = () => {
    if (mappings.length === 0) {
      setError('At least one mapping is required');
      return;
    }

    onNext();
  };

  return (
    <div className="mx-auto max-w-5xl">
      <StepIndicator current={3} />

      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Map your fields</h1>
        <div className="text-right">
          <div className="text-sm font-semibold text-primary">75% Complete</div>
          <div className="mt-1 h-2 w-32 rounded-full bg-gray-200">
            <div className="h-2 rounded-full bg-primary" style={{ width: '75%' }} />
          </div>
        </div>
      </div>

      <p className="mb-8 text-gray-600">
        Match {providerName} source fields and labels to SprintForge concepts for reliable insights.
      </p>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!integrationId && (
        <div className="mb-6 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700">
          Complete previous steps to configure field mappings.
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center">
            <div className="mr-3 flex h-8 w-8 items-center justify-center rounded bg-blue-50">
              <div className="grid grid-cols-2 gap-0.5">
                <div className="h-1.5 w-1.5 bg-primary" />
                <div className="h-1.5 w-1.5 bg-primary" />
                <div className="h-1.5 w-1.5 bg-primary" />
                <div className="h-1.5 w-1.5 bg-primary" />
              </div>
            </div>
            <h3 className="font-semibold text-gray-900">Data Mapping Configuration</h3>
          </div>
          <button
            onClick={refreshMappings}
            disabled={isRescanning || !integrationId}
            className="flex items-center text-sm font-semibold text-primary hover:text-primary-dark disabled:opacity-50"
          >
            <RefreshCw className="mr-1 h-4 w-4" />
            {isRescanning ? 'Rescanning...' : `Rescan ${providerName} Sources`}
          </button>
        </div>

        <div className="mb-4 grid grid-cols-12 gap-4 text-xs font-semibold uppercase text-gray-500">
          <div className="col-span-4">{providerName} Source</div>
          <div className="col-span-3">SprintForge Concept</div>
          <div className="col-span-4">Description</div>
          <div className="col-span-1">Action</div>
        </div>

        {isLoading ? (
          <div className="py-8">
            <Loading />
          </div>
        ) : mappings.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">No mappings available yet.</p>
        ) : (
          <div className="space-y-3">
            {mappings.map((mapping) => (
              <div
                key={mapping.id}
                className="grid grid-cols-12 items-center gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4"
              >
                <div className="col-span-4 flex items-center">
                  <div className={`mr-3 h-4 w-4 rounded ${mappingColor(mapping.sourceLabel)}`} />
                  <div>
                    <div className="font-semibold text-gray-900">{mapping.sourceLabel}</div>
                    <div className="text-xs text-gray-500">Source: {mapping.sourceType}</div>
                  </div>
                </div>

                <div className="col-span-3">
                  <div className="relative">
                    <select
                      value={mapping.sprintForgeType}
                      onChange={(event) => updateMappingTarget(mapping, event.target.value)}
                      className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3 py-2 pr-8 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      {mappingTargets.map((target) => (
                        <option key={target} value={target}>
                          {target}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-gray-400" />
                  </div>
                </div>

                <div className="col-span-4">
                  <p className="text-sm italic text-gray-600">{mapping.description}</p>
                </div>

                <div className="col-span-1">
                  <button
                    onClick={() => deleteMapping(mapping.id)}
                    className="text-red-600 hover:text-red-700"
                    title="Delete mapping"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 rounded-lg border border-gray-200 p-4">
          <h4 className="mb-3 text-sm font-semibold text-gray-900">Add manual mapping</h4>
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-4">
              <input
                list="source-labels"
                value={newSourceLabel}
                onChange={(event) => setNewSourceLabel(event.target.value)}
                placeholder="Source label / status"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <datalist id="source-labels">
                {sourceLabels.map((label) => (
                  <option key={label} value={label} />
                ))}
              </datalist>
            </div>

            <div className="col-span-3">
              <input
                value={newSourceType}
                onChange={(event) => setNewSourceType(event.target.value)}
                placeholder="Source type"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="col-span-3">
              <select
                value={newTarget}
                onChange={(event) => setNewTarget(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                {mappingTargets.map((target) => (
                  <option key={target} value={target}>
                    {target}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <button
                onClick={addManualMapping}
                className="flex w-full items-center justify-center rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                <Plus className="mr-1 h-4 w-4" />
                Add
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <button onClick={onBack} className="flex items-center font-semibold text-gray-700 hover:text-gray-900">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Source Selection
        </button>
        <div className="text-right">
          <div className="mb-1 text-xs text-gray-500">{mappings.length} mapping(s) configured</div>
          <Button variant="primary" onClick={handleContinue} disabled={!integrationId}>
            Save and Continue
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
