'use client';

import type { OceanPersonality, OceanTrait } from '@/types/persona';

interface OceanSliderRow {
  trait: OceanTrait;
  label: string;
  lowLabel: string;
  highLabel: string;
}

const OCEAN_ROWS: OceanSliderRow[] = [
  { trait: 'openness', label: 'Openness', lowLabel: 'Traditional', highLabel: 'Curious' },
  { trait: 'conscientiousness', label: 'Conscientiousness', lowLabel: 'Flexible', highLabel: 'Disciplined' },
  { trait: 'extraversion', label: 'Extraversion', lowLabel: 'Introverted', highLabel: 'Extraverted' },
  { trait: 'agreeableness', label: 'Agreeableness', lowLabel: 'Challenging', highLabel: 'Cooperative' },
  { trait: 'neuroticism', label: 'Neuroticism', lowLabel: 'Resilient', highLabel: 'Sensitive' },
];

interface OceanSlidersProps {
  personality: OceanPersonality;
  onChange: (personality: OceanPersonality) => void;
  disabled?: boolean;
}

export function OceanSliders({ personality, onChange, disabled = false }: OceanSlidersProps) {
  function handleChange(trait: OceanTrait, value: number) {
    onChange({ ...personality, [trait]: value });
  }

  return (
    <div className="space-y-4">
      {OCEAN_ROWS.map(({ trait, label, lowLabel, highLabel }) => {
        const value = personality[trait];
        const pct = ((value - 1) / 9) * 100;

        return (
          <div key={trait} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-primary">{label}</span>
              <span className="text-xs tabular-nums font-medium text-accent">{value}</span>
            </div>

            <div className="relative">
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={value}
                disabled={disabled}
                onChange={(e) => handleChange(trait, parseInt(e.target.value, 10))}
                className="
                  w-full h-1.5 appearance-none rounded-full cursor-pointer
                  bg-surface-overlay disabled:cursor-not-allowed disabled:opacity-50
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:w-3.5
                  [&::-webkit-slider-thumb]:h-3.5
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-accent
                  [&::-webkit-slider-thumb]:shadow-[0_0_0_3px_var(--surface)]
                  [&::-webkit-slider-thumb]:transition-shadow
                  [&::-webkit-slider-thumb]:hover:shadow-[0_0_0_3px_var(--surface),0_0_0_5px_var(--accent-muted)]
                  [&::-moz-range-thumb]:w-3.5
                  [&::-moz-range-thumb]:h-3.5
                  [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:bg-accent
                  [&::-moz-range-thumb]:border-none
                  [&::-moz-range-thumb]:shadow-[0_0_0_3px_var(--surface)]
                "
                style={{
                  background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, var(--surface-overlay) ${pct}%, var(--surface-overlay) 100%)`,
                }}
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-text-tertiary">{lowLabel}</span>
              <span className="text-xs text-text-tertiary">{highLabel}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
