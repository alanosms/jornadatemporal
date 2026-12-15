import { useEffect, useMemo, useRef } from 'react';
import { useSettings, type Theme } from '../settings';

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { settings, update, deviceTimeZone } = useSettings();
  const zones = useMemo(() => {
    try {
      return Intl.supportedValuesOf('timeZone');
    } catch {
      return [deviceTimeZone];
    }
  }, [deviceTimeZone]);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="settings-title" onClose={onClose}>
      <header className="dialog__head">
        <h2 id="settings-title">Settings</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
          ×
        </button>
      </header>

      <label className="field">
        <span className="field__label">Time zone</span>
        <select value={settings.timeZone ?? ''} onChange={(e) => update({ timeZone: e.target.value || null })}>
          <option value="">This device ({deviceTimeZone.replace(/_/g, ' ')})</option>
          {zones.map((z) => (
            <option key={z} value={z}>
              {z.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="segmented">
        <legend>Weeks start on</legend>
        {([
          [1, 'Monday'],
          [7, 'Sunday'],
        ] as const).map(([value, label]) => (
          <label key={value}>
            <input type="radio" name="week-start" checked={settings.weekStart === value} onChange={() => update({ weekStart: value })} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="segmented">
        <legend>Appearance</legend>
        {(['system', 'dark', 'light'] as Theme[]).map((t) => (
          <label key={t}>
            <input type="radio" name="theme" checked={settings.theme === t} onChange={() => update({ theme: t })} />
            <span>{t[0]?.toUpperCase() + t.slice(1)}</span>
          </label>
        ))}
      </fieldset>

      <p className="hint">Settings are saved in this browser only.</p>
    </dialog>
  );
}
