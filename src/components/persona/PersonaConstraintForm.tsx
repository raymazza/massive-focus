'use client';

import { useState, useCallback } from 'react';
import type { PersonaConstraints } from '@/types/persona-constraints';
import { Spinner } from '@/components/ui/Spinner';

/* -------------------------------------------------------------------------- */
/*  Constants                                                                  */
/* -------------------------------------------------------------------------- */

const GENDER_OPTIONS = ['Male', 'Female', 'Non-binary'] as const;

const INCOME_BRACKETS = [
  { value: 0, label: 'Any' },
  { value: 20000, label: '$20k' },
  { value: 30000, label: '$30k' },
  { value: 50000, label: '$50k' },
  { value: 75000, label: '$75k' },
  { value: 100000, label: '$100k' },
  { value: 150000, label: '$150k' },
  { value: 200000, label: '$200k' },
  { value: 300000, label: '$300k+' },
] as const;

const EDUCATION_OPTIONS = [
  { value: 'high-school', label: 'High School' },
  { value: 'some-college', label: 'Some College' },
  { value: 'bachelors', label: "Bachelor's" },
  { value: 'masters', label: "Master's" },
  { value: 'doctorate', label: 'Doctorate' },
] as const;

/* -------------------------------------------------------------------------- */
/*  Component                                                                  */
/* -------------------------------------------------------------------------- */

interface PersonaConstraintFormProps {
  onGenerate: (constraints: PersonaConstraints, count: number) => void;
  isGenerating: boolean;
  defaultCount?: number;
}

export function PersonaConstraintForm({
  onGenerate,
  isGenerating,
  defaultCount = 6,
}: PersonaConstraintFormProps) {
  /* ---- Local state ---- */
  const [ageMin, setAgeMin] = useState<number | ''>('');
  const [ageMax, setAgeMax] = useState<number | ''>('');
  const [genders, setGenders] = useState<Set<string>>(new Set());
  const [locations, setLocations] = useState('');
  const [occupations, setOccupations] = useState('');
  const [incomeMin, setIncomeMin] = useState(0);
  const [incomeMax, setIncomeMax] = useState(0);
  const [education, setEducation] = useState<Set<string>>(new Set());
  const [familyStatus, setFamilyStatus] = useState('');
  const [interests, setInterests] = useState('');
  const [customRequirements, setCustomRequirements] = useState('');
  const [count, setCount] = useState(defaultCount);

  /* ---- Helpers ---- */

  const toggleGender = useCallback((g: string) => {
    setGenders((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });
  }, []);

  const toggleEducation = useCallback((e: string) => {
    setEducation((prev) => {
      const next = new Set(prev);
      if (next.has(e)) next.delete(e);
      else next.add(e);
      return next;
    });
  }, []);

  function csvToArray(value: string): string[] {
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  /* ---- Submit ---- */

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const constraints: PersonaConstraints = {};

    if (ageMin !== '' || ageMax !== '') {
      constraints.ageRange = {
        min: ageMin === '' ? 18 : ageMin,
        max: ageMax === '' ? 80 : ageMax,
      };
    }

    if (genders.size > 0) constraints.genders = Array.from(genders);

    const locs = csvToArray(locations);
    if (locs.length > 0) constraints.locations = locs;

    const occs = csvToArray(occupations);
    if (occs.length > 0) constraints.occupations = occs;

    if (incomeMin > 0 || incomeMax > 0) {
      constraints.incomeRange = {
        min: incomeMin,
        max: incomeMax || 999999,
      };
    }

    if (education.size > 0) constraints.education = Array.from(education);

    const fam = csvToArray(familyStatus);
    if (fam.length > 0) constraints.familyStatus = fam;

    const int = csvToArray(interests);
    if (int.length > 0) constraints.interests = int;

    if (customRequirements.trim()) {
      constraints.customRequirements = customRequirements.trim();
    }

    onGenerate(constraints, count);
  }

  /* ---- Shared styles ---- */

  const inputCls =
    'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-colors';

  const selectCls =
    'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-colors appearance-none';

  const labelCls = 'block text-sm font-medium text-text-primary mb-1.5';

  const helperCls = 'text-xs text-text-tertiary mt-1';

  /* ---- Render ---- */

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Two-column grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
        {/* Age range */}
        <fieldset>
          <legend className={labelCls}>Age Range</legend>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={120}
              placeholder="Min"
              value={ageMin}
              onChange={(e) =>
                setAgeMin(e.target.value === '' ? '' : parseInt(e.target.value, 10))
              }
              className={inputCls}
            />
            <span className="text-text-tertiary text-sm shrink-0">&ndash;</span>
            <input
              type="number"
              min={1}
              max={120}
              placeholder="Max"
              value={ageMax}
              onChange={(e) =>
                setAgeMax(e.target.value === '' ? '' : parseInt(e.target.value, 10))
              }
              className={inputCls}
            />
          </div>
        </fieldset>

        {/* Gender */}
        <fieldset>
          <legend className={labelCls}>Gender</legend>
          <div className="flex flex-wrap gap-2">
            {GENDER_OPTIONS.map((g) => {
              const active = genders.has(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGender(g)}
                  className={`
                    px-3 py-1.5 rounded-full text-sm font-medium border transition-colors
                    ${
                      active
                        ? 'bg-accent-muted border-accent text-accent'
                        : 'bg-surface border-border text-text-secondary hover:border-border hover:bg-surface-raised'
                    }
                  `}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Locations */}
        <div>
          <label className={labelCls}>Locations</label>
          <input
            type="text"
            placeholder="e.g., east coast, rural midwest"
            value={locations}
            onChange={(e) => setLocations(e.target.value)}
            className={inputCls}
          />
          <p className={helperCls}>Comma-separated regions or areas</p>
        </div>

        {/* Occupations */}
        <div>
          <label className={labelCls}>Occupations</label>
          <input
            type="text"
            placeholder="e.g., teacher, software engineer"
            value={occupations}
            onChange={(e) => setOccupations(e.target.value)}
            className={inputCls}
          />
          <p className={helperCls}>Comma-separated job titles or fields</p>
        </div>

        {/* Income range */}
        <fieldset>
          <legend className={labelCls}>Income Range</legend>
          <div className="flex items-center gap-2">
            <select
              value={incomeMin}
              onChange={(e) => setIncomeMin(parseInt(e.target.value, 10))}
              className={selectCls}
            >
              {INCOME_BRACKETS.map((b) => (
                <option key={`min-${b.value}`} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
            <span className="text-text-tertiary text-sm shrink-0">&ndash;</span>
            <select
              value={incomeMax}
              onChange={(e) => setIncomeMax(parseInt(e.target.value, 10))}
              className={selectCls}
            >
              {INCOME_BRACKETS.map((b) => (
                <option key={`max-${b.value}`} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
        </fieldset>

        {/* Education */}
        <fieldset>
          <legend className={labelCls}>Education</legend>
          <div className="flex flex-wrap gap-2">
            {EDUCATION_OPTIONS.map(({ value, label }) => {
              const active = education.has(value);
              return (
                <label
                  key={value}
                  className={`
                    inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border cursor-pointer transition-colors select-none
                    ${
                      active
                        ? 'bg-accent-muted border-accent text-accent'
                        : 'bg-surface border-border text-text-secondary hover:bg-surface-raised'
                    }
                  `}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleEducation(value)}
                    className="sr-only"
                  />
                  <span
                    className={`
                      w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors
                      ${active ? 'bg-accent border-accent' : 'border-border'}
                    `}
                  >
                    {active && (
                      <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Family status */}
        <div>
          <label className={labelCls}>Family Status</label>
          <input
            type="text"
            placeholder="e.g., married with children, single parent"
            value={familyStatus}
            onChange={(e) => setFamilyStatus(e.target.value)}
            className={inputCls}
          />
          <p className={helperCls}>Comma-separated descriptions</p>
        </div>

        {/* Interests */}
        <div>
          <label className={labelCls}>Interests</label>
          <input
            type="text"
            placeholder="e.g., cooking, mobile games, fitness"
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            className={inputCls}
          />
          <p className={helperCls}>Comma-separated hobbies or topics</p>
        </div>
      </div>

      {/* Custom requirements - full width */}
      <div>
        <label className={labelCls}>Custom Requirements</label>
        <textarea
          rows={3}
          placeholder="e.g., must walk over a mile to work, should have experience with subscription services"
          value={customRequirements}
          onChange={(e) => setCustomRequirements(e.target.value)}
          className={`${inputCls} resize-y min-h-[4.5rem]`}
        />
        <p className={helperCls}>Free-text instructions for the AI persona generator</p>
      </div>

      {/* Footer: count + submit */}
      <div className="flex items-end gap-4 pt-2">
        <div className="w-32">
          <label className={labelCls}>Participants</label>
          <input
            type="number"
            min={1}
            max={50}
            value={count}
            onChange={(e) => setCount(parseInt(e.target.value, 10) || 1)}
            className={inputCls}
          />
        </div>

        <button
          type="submit"
          disabled={isGenerating}
          className="
            flex-1 inline-flex items-center justify-center gap-2 rounded-lg
            bg-accent px-5 py-2.5 text-sm font-semibold text-white
            hover:bg-accent-hover transition-colors
            disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          {isGenerating ? (
            <>
              <Spinner size="sm" />
              Generating...
            </>
          ) : (
            'Generate Personas'
          )}
        </button>
      </div>
    </form>
  );
}
