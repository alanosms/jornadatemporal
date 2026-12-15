import { useEffect, useRef, useState } from 'react';
import type { Temporal, Weekday } from '../core';
import { CARD_SIZE, cardCaption, drawShareCard, loadCardFonts, type CardFormat, type CardTheme } from './shareCard';

interface Props {
  readonly now: Temporal.ZonedDateTime;
  readonly weekStart: Weekday;
  readonly onClose: () => void;
}

export function ShareDialog({ now, weekStart, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [format, setFormat] = useState<CardFormat>('post');
  const [theme, setTheme] = useState<CardTheme>('dark');
  const [copied, setCopied] = useState(false);
  // Freeze the moment the dialog opened so the preview and the file match.
  const [moment] = useState(now);
  const caption = cardCaption(moment);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadCardFonts().then(() => {
      if (!cancelled && canvasRef.current) drawShareCard(canvasRef.current, moment, weekStart, format, theme);
    });
    return () => {
      cancelled = true;
    };
  }, [moment, weekStart, format, theme]);

  const download = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jornada-temporal-${moment.toPlainDate().toString()}-${format}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the caption stays visible and selectable */
    }
  };

  return (
    <dialog ref={dialogRef} className="dialog dialog--share" aria-labelledby="share-title" onClose={onClose}>
      <header className="dialog__head">
        <h2 id="share-title">Today, as an image</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
          ×
        </button>
      </header>

      <div className="share">
        <div className={`share__preview share__preview--${format}`}>
          <canvas ref={canvasRef} aria-label={`Preview: ${caption}`} role="img" />
        </div>

        <div className="share__controls">
          <fieldset className="segmented">
            <legend>Format</legend>
            {(Object.keys(CARD_SIZE) as CardFormat[]).map((f) => (
              <label key={f}>
                <input type="radio" name="format" checked={format === f} onChange={() => setFormat(f)} />
                <span>{CARD_SIZE[f].label}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="segmented">
            <legend>Theme</legend>
            {(['dark', 'light'] as const).map((t) => (
              <label key={t}>
                <input type="radio" name="card-theme" checked={theme === t} onChange={() => setTheme(t)} />
                <span>{t === 'dark' ? 'Dark' : 'Light'}</span>
              </label>
            ))}
          </fieldset>

          <div className="field">
            <span className="field__label">Caption</span>
            <p className="caption-text">{caption}</p>
          </div>

          <div className="share__buttons">
            <button type="button" className="button button--primary" onClick={download}>
              Download PNG
            </button>
            <button type="button" className="button" onClick={copy}>
              {copied ? 'Copied' : 'Copy caption'}
            </button>
          </div>
          <p className="hint">Generated in your browser. {CARD_SIZE[format].width}×{CARD_SIZE[format].height}px.</p>
        </div>
      </div>
    </dialog>
  );
}
