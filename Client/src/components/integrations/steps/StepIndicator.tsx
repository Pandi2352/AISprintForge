import { Check } from 'lucide-react';

const steps = [
  { number: 1, label: 'AUTH' },
  { number: 2, label: 'SOURCE' },
  { number: 3, label: 'MAPPING' },
  { number: 4, label: 'FINALIZE' },
];

export function StepIndicator({ current }: { current: number }) {
  return (
    <div className="mb-12 flex items-center justify-center">
      {steps.map((step, idx) => (
        <div key={step.number} className="flex items-center">
          <div className="flex flex-col items-center">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full font-semibold transition-colors ${
                current > step.number
                  ? 'bg-green-500 text-white'
                  : current === step.number
                    ? 'bg-primary text-white'
                    : 'bg-gray-200 text-gray-400'
              }`}
            >
              {current > step.number ? <Check className="h-5 w-5" /> : step.number}
            </div>
            <div
              className={`mt-2 text-xs font-semibold ${
                current >= step.number ? 'text-primary' : 'text-gray-400'
              }`}
            >
              {step.label}
            </div>
          </div>
          {idx < steps.length - 1 && (
            <div
              className={`mx-4 mb-6 h-0.5 w-24 ${
                current > step.number ? 'bg-green-500' : current === step.number ? 'bg-primary' : 'bg-gray-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
