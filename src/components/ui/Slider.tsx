"use client";

import { type InputHTMLAttributes } from "react";

interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange" | "value"> {
  label?: string;
  description?: string;
  lowLabel?: string;
  highLabel?: string;
  showValue?: boolean;
  value: number;
  onChange: (value: number) => void;
}

export function Slider({
  label,
  description,
  lowLabel,
  highLabel,
  showValue = true,
  min = 0,
  max = 100,
  step = 1,
  value,
  onChange,
  disabled,
  className = "",
  id,
  ...props
}: SliderProps) {
  const sliderId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {(label || showValue) && (
        <div className="flex items-center justify-between">
          {label && (
            <label
              htmlFor={sliderId}
              className="text-sm font-medium text-text-secondary"
            >
              {label}
            </label>
          )}
          {showValue && (
            <span className="text-sm font-medium tabular-nums text-accent">
              {value}
            </span>
          )}
        </div>
      )}
      {description && (
        <p className="text-xs text-text-tertiary">{description}</p>
      )}
      <input
        id={sliderId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        disabled={disabled}
        className={`
          w-full h-1.5 rounded-full appearance-none cursor-pointer
          bg-surface-overlay
          accent-accent
          disabled:cursor-not-allowed disabled:opacity-50
          [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:h-4
          [&::-webkit-slider-thumb]:w-4
          [&::-webkit-slider-thumb]:rounded-full
          [&::-webkit-slider-thumb]:bg-accent
          [&::-webkit-slider-thumb]:shadow-sm
          [&::-webkit-slider-thumb]:shadow-accent/30
          [&::-webkit-slider-thumb]:transition-transform
          [&::-webkit-slider-thumb]:duration-150
          [&::-webkit-slider-thumb]:hover:scale-110
          [&::-moz-range-thumb]:h-4
          [&::-moz-range-thumb]:w-4
          [&::-moz-range-thumb]:rounded-full
          [&::-moz-range-thumb]:border-0
          [&::-moz-range-thumb]:bg-accent
          [&::-moz-range-thumb]:shadow-sm
          [&::-moz-range-thumb]:shadow-accent/30
          [&::-webkit-slider-runnable-track]:rounded-full
          [&::-moz-range-track]:rounded-full
          [&::-moz-range-track]:bg-surface-overlay
        `}
        {...props}
      />
      {(lowLabel || highLabel) && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-text-muted">{lowLabel}</span>
          <span className="text-xs text-text-muted">{highLabel}</span>
        </div>
      )}
    </div>
  );
}
