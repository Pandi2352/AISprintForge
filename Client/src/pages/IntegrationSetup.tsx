import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { StepAuth } from '@/components/integrations/steps/StepAuth';
import { StepSource } from '@/components/integrations/steps/StepSource';
import { StepMapping } from '@/components/integrations/steps/StepMapping';
import { StepFinalize } from '@/components/integrations/steps/StepFinalize';
import { integrations } from '@/constants/integrations';

export type Step = 1 | 2 | 3 | 4;

function SetupWizard({ provider, initialIntegrationId }: { provider: string; initialIntegrationId?: string }) {
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [integrationId, setIntegrationId] = useState<string | undefined>(initialIntegrationId);

  const integration = integrations.find((item) => item.id === provider);
  const providerName = integration?.name ?? provider ?? 'Unknown';

  return (
    <div className="py-8">
      {currentStep === 1 && (
        <StepAuth
          provider={provider}
          providerName={providerName}
          integrationId={integrationId}
          onIntegrationReady={setIntegrationId}
          onNext={() => setCurrentStep(2)}
        />
      )}
      {currentStep === 2 && (
        <StepSource
          provider={provider}
          providerName={providerName}
          integrationId={integrationId}
          onBack={() => setCurrentStep(1)}
          onNext={() => setCurrentStep(3)}
        />
      )}
      {currentStep === 3 && (
        <StepMapping
          provider={provider}
          providerName={providerName}
          integrationId={integrationId}
          onBack={() => setCurrentStep(2)}
          onNext={() => setCurrentStep(4)}
        />
      )}
      {currentStep === 4 && (
        <StepFinalize
          provider={provider}
          providerName={providerName}
          integrationId={integrationId}
          onBack={() => setCurrentStep(3)}
        />
      )}
    </div>
  );
}

export function IntegrationSetup() {
  const { provider = '' } = useParams<{ provider: string }>();
  const [searchParams] = useSearchParams();
  const initialIntegrationId = searchParams.get('integrationId') ?? undefined;

  // Key resets all state when provider or integrationId changes in the URL
  const key = `${provider}-${initialIntegrationId ?? ''}`;

  return <SetupWizard key={key} provider={provider} initialIntegrationId={initialIntegrationId} />;
}
