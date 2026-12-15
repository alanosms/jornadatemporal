import {
  formatPercent,
  periodSpan,
  progress,
  weekOffset,
  yearCalendar,
  type Period,
  type Temporal,
  type Weekday,
} from '../core';

export type CardFormat = 'post' | 'story';
export type CardTheme = 'dark' | 'light';

export const CARD_SIZE: Record<CardFormat, { width: number; height: number; label: string }> = {
  post: { width: 1080, height: 1350, label: 'Post · 4:5' },
  story: { width: 1080, height: 1920, label: 'Story · 9:16' },
};

const PALETTE: Record<CardTheme, { bg: string; fg: string; muted: string; faint: string; accent: string }> = {
  dark: { bg: '#0b0b0c', fg: '#ececea', muted: '#8b8b88', faint: '#2f2f32', accent: '#ff5b37' },
  light: { bg: '#f6f5f2', fg: '#151514', muted: '#6b6a66', faint: '#d6d4ce', accent: '#e2401f' },
};

const SANS = '"Geist Variable", system-ui, sans-serif';
const MONO = '"Geist Mono Variable", ui-monospace, monospace';

export async function loadCardFonts(): Promise<void> {
  await Promise.all([
    document.fonts.load(`300 100px ${SANS}`),
    document.fonts.load(`400 100px ${SANS}`),
    document.fonts.load(`400 30px ${MONO}`),
  ]);
}

export function cardCaption(now: Temporal.ZonedDateTime): string {
  const year = progress(periodSpan('year', now), now.toInstant());
  const cal = yearCalendar(now.toPlainDate());
  const left = cal.daysRemaining;
  return `${cal.year} is ${formatPercent(year.ratio, 2)}% complete. ${left} ${left === 1 ? 'day' : 'days'} to go.`;
}

/**
 * Draws the daily card straight onto a canvas (no DOM screenshotting), so the
 * output is crisp and identical on every device.
 */
export function drawShareCard(
  canvas: HTMLCanvasElement,
  now: Temporal.ZonedDateTime,
  weekStart: Weekday,
  format: CardFormat,
  theme: CardTheme,
): void {
  const { width: W, height: H } = CARD_SIZE[format];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const c = PALETTE[theme];
  const pad = 96;
  const inner = W - pad * 2;
  const today = now.toPlainDate();
  const cal = yearCalendar(today);
  const ratioOf = (p: Period) => progress(periodSpan(p, now, weekStart), now.toInstant()).ratio;

  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  // Header and footer.
  ctx.font = `400 28px ${MONO}`;
  ctx.fillStyle = c.muted;
  ctx.textAlign = 'left';
  ctx.fillText('jornada temporal', pad, pad + 20);
  ctx.textAlign = 'right';
  ctx.fillText(today.toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), W - pad, pad + 20);

  ctx.textAlign = 'left';
  ctx.fillText(`Day ${cal.dayOfYear} of ${cal.daysInYear}`, pad, H - pad);
  ctx.textAlign = 'right';
  ctx.fillText(`${cal.daysRemaining} ${cal.daysRemaining === 1 ? 'day' : 'days'} to go`, W - pad, H - pad);

  // Content stack, vertically centred between header and footer.
  const heroSize = 260;
  const gridCell = inner / 54;
  const gridH = gridCell * 7;
  const rowGap = 76;
  const blocks = heroSize * 0.78 + 40 + 44 + 110 + gridH + 110 + rowGap * 2 + 10;
  let y = (H - blocks) / 2 + heroSize * 0.78;

  // Hero figure: integer dominant, decimals receding.
  const [int = '0', frac = '00'] = formatPercent(ratioOf('year'), 2).split('.');
  ctx.textAlign = 'left';
  ctx.fillStyle = c.fg;
  ctx.font = `300 ${heroSize}px ${SANS}`;
  ctx.fillText(int, pad - 8, y);
  let x = pad - 8 + ctx.measureText(int).width;
  ctx.fillStyle = c.muted;
  ctx.font = `300 ${heroSize * 0.42}px ${SANS}`;
  ctx.fillText(`.${frac}%`, x + 6, y);

  y += 40 + 44;
  ctx.fillStyle = c.fg;
  ctx.font = `400 44px ${SANS}`;
  ctx.fillText(`of ${cal.year} has passed.`, pad, y);

  // Year grid.
  y += 110 - gridCell;
  const offset = weekOffset(cal.firstDay, weekStart);
  const r = gridCell * 0.3;
  for (let i = 0; i < cal.daysInYear; i++) {
    const pos = offset + i;
    const cx = pad + Math.floor(pos / 7) * gridCell + gridCell / 2;
    const cy = y + (pos % 7) * gridCell + gridCell / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    if (i === cal.dayOfYear - 1) {
      ctx.fillStyle = c.accent;
      ctx.fill();
    } else if (i < cal.dayOfYear - 1) {
      ctx.fillStyle = c.fg;
      ctx.fill();
    } else {
      ctx.strokeStyle = c.faint;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Period lines (the day is omitted: it depends on the export time).
  y += gridH + 110;
  const rows: [string, Period][] = [
    ['Week', 'week'],
    ['Month', 'month'],
    ['Year', 'year'],
  ];
  const labelW = 150;
  const pctW = 170;
  const lineX = pad + labelW;
  const lineW = inner - labelW - pctW;
  rows.forEach(([label, period], k) => {
    const ry = y + k * rowGap;
    const ratio = ratioOf(period);
    ctx.textAlign = 'left';
    ctx.fillStyle = c.muted;
    ctx.font = `400 30px ${SANS}`;
    ctx.fillText(label, pad, ry);
    ctx.fillStyle = c.faint;
    ctx.fillRect(lineX, ry - 11, lineW, 3);
    ctx.fillStyle = c.fg;
    ctx.fillRect(lineX, ry - 11, lineW * ratio, 3);
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.arc(lineX + lineW * ratio, ry - 9.5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillStyle = c.fg;
    ctx.font = `400 30px ${MONO}`;
    ctx.fillText(`${formatPercent(ratio, 2)}%`, W - pad, ry);
  });
}
