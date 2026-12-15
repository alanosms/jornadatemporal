import { useState, type FormEvent } from 'react';
import { DEFAULT_LIFESPAN_YEARS, Temporal, formatPercent, lifeInWeeks } from '../core';
import { useNow } from '../hooks/useNow';
import { useSettings } from '../settings';
import { useStoredState } from '../storage';
import { LifeGrid } from '../ui/LifeGrid';

interface LifeSettings {
  readonly birth: string | null;
  readonly years: number;
}

function isLifeSettings(v: unknown): v is LifeSettings {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  return (s.birth === null || typeof s.birth === 'string') && typeof s.years === 'number';
}

function parseDate(value: string): Temporal.PlainDate | null {
  try {
    return Temporal.PlainDate.from(value, { overflow: 'reject' });
  } catch {
    return null;
  }
}

export function LifeView() {
  const { timeZone } = useSettings();
  const [stored, setStored] = useStoredState<LifeSettings>('jt.life', { birth: null, years: DEFAULT_LIFESPAN_YEARS }, isLifeSettings);
  const instant = useNow(60_000);
  const today = instant.toZonedDateTimeISO(timeZone).toPlainDate();

  const [birthInput, setBirthInput] = useState(stored.birth ?? '');
  const [yearsInput, setYearsInput] = useState(String(stored.years));
  const [error, setError] = useState<string | null>(null);

  const birth = stored.birth ? parseDate(stored.birth) : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const b = parseDate(birthInput);
    const years = Number(yearsInput);
    if (!b) return setError('Enter a valid birth date.');
    if (Temporal.PlainDate.compare(b, today) > 0) return setError('The birth date is in the future.');
    if (!Number.isInteger(years) || years < 1 || years > 120) return setError('Lifespan must be between 1 and 120 years.');
    setError(null);
    setStored({ birth: b.toString(), years });
  };

  const form = (
    <form className="form form--inline" onSubmit={submit} noValidate>
      <label className="field">
        <span className="field__label">Born on</span>
        <input type="date" value={birthInput} max={today.toString()} onChange={(e) => setBirthInput(e.target.value)} required />
      </label>
      <label className="field field--narrow">
        <span className="field__label">Lifespan (years)</span>
        <input type="number" inputMode="numeric" min={1} max={120} value={yearsInput} onChange={(e) => setYearsInput(e.target.value)} />
      </label>
      <button type="submit" className="button button--primary">
        {birth ? 'Update' : 'Show my weeks'}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );

  if (!birth) {
    return (
      <section aria-labelledby="life-title" className="view">
        <h1 id="life-title" className="title">
          Life in weeks
        </h1>
        <p className="lede">
          Each row is one year of your life, each mark one week. It is not meant to be morbid — only to make the weeks
          visible enough to choose what goes into them.
        </p>
        {form}
        <p className="hint">Your birth date is stored only in this browser and never leaves this device.</p>
      </section>
    );
  }

  const life = lifeInWeeks(birth, today, stored.years);
  return (
    <section aria-labelledby="life-title" className="view">
      <h1 id="life-title" className="title">
        Life in weeks
      </h1>
      <dl className="stats">
        <div>
          <dt>Weeks lived</dt>
          <dd className="num">{life.livedWeeks.toLocaleString('en-GB')}</dd>
        </div>
        <div>
          <dt>Weeks ahead</dt>
          <dd className="num">{(life.totalWeeks - life.livedWeeks).toLocaleString('en-GB')}</dd>
        </div>
        <div>
          <dt>Of {stored.years} years</dt>
          <dd className="num">{formatPercent(life.ratio, 2)}%</dd>
        </div>
      </dl>
      <LifeGrid life={life} />
      <details className="details">
        <summary>Change or forget</summary>
        {form}
        <button
          type="button"
          className="link-button"
          onClick={() => {
            setStored({ birth: null, years: DEFAULT_LIFESPAN_YEARS });
            setBirthInput('');
          }}
        >
          Forget my birth date
        </button>
      </details>
    </section>
  );
}
