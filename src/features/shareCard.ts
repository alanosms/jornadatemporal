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

const PALETTE: Record<CardTheme, { bg: string; fg: string; muted: string; faint: string }> = {
  light: { bg: '#ffffff', fg: '#1b1b1a', muted: '#6f6f6c', faint: '#d9d9d6' },
  dark: { bg: '#161615', fg: '#e9e8e4', muted: '#93928d', faint: '#3a3a38' },
};

const SERIF = '"Newsreader Variable", Georgia, serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export async function loadCardFonts(): Promise<void> {
  await Promise.all([document.fonts.load(`360 100px ${SERIF}`), document.fonts.load(`400 40px ${SERIF}`)]);
}

export function cardCaption(now: Temporal.ZonedDateTime): string {
  const year = progress(periodSpan('year', now), now.toInstant());
  const cal = yearCalendar(now.toPlainDate());
  const left = cal.daysRemaining;
  return `${formatPercent(year.ratio, 2)}% of ${cal.year} has passed. ${left} ${left === 1 ? 'day' : 'days'} left.`;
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
  const left = cal.daysRemaining;

  // Header and footer.
  ctx.fillStyle = c.fg;
  ctx.textAlign = 'left';
  ctx.font = `500 34px ${SERIF}`;
  ctx.fillText('Jornada Temporal', pad, pad + 24);
  ctx.fillStyle = c.muted;
  ctx.textAlign = 'right';
  ctx.font = `400 28px ${SANS}`;
  ctx.fillText(today.toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), W - pad, pad + 24);

  ctx.textAlign = 'left';
  ctx.fillText(`Day ${cal.dayOfYear} of ${cal.daysInYear}`, pad, H - pad);
  ctx.textAlign = 'right';
  ctx.fillText(`${left} ${left === 1 ? 'day' : 'days'} left`, W - pad, H - pad);

  // Content stack, vertically centred between header and footer.
  const heroSize = 250;
  const gridCell = inner / 54;
  const gridH = gridCell * 7;
  const rowGap = 74;
  const blocks = heroSize * 0.74 + 84 + 100 + gridH + 110 + rowGap * 2;
  let y = (H - blocks) / 2 + heroSize * 0.74;

  // Hero figure: integer dominant, decimals receding.
  const [int = '0', frac = '00'] = formatPercent(ratioOf('year'), 2).split('.');
  ctx.textAlign = 'left';
  ctx.fillStyle = c.fg;
  ctx.font = `360 ${heroSize}px ${SERIF}`;
  ctx.fillText(int, pad - 6, y);
  const x = pad - 6 + ctx.measureText(int).width;
  ctx.fillStyle = c.muted;
  ctx.font = `360 ${heroSize * 0.5}px ${SERIF}`;
  ctx.fillText(`.${frac}%`, x + 4, y);

  y += 84;
  ctx.font = `400 38px ${SANS}`;
  ctx.fillText(`of ${cal.year} has passed`, pad, y);

  // Year grid; today is a ring, not a colour.
  y += 100 - gridCell;
  const offset = weekOffset(cal.firstDay, weekStart);
  const r = gridCell * 0.28;
  for (let i = 0; i < cal.daysInYear; i++) {
    const pos = offset + i;
    const cx = pad + Math.floor(pos / 7) * gridCell + gridCell / 2;
    const cy = y + (pos % 7) * gridCell + gridCell / 2;
    ctx.beginPath();
    if (i === cal.dayOfYear - 1) {
      ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = c.fg;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.strokeStyle = c.fg;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (i < cal.dayOfYear - 1) {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = c.fg;
      ctx.fill();
    } else {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = c.faint;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Period lines (the day is left out: it depends on the export time).
  y += gridH + 110;
  const rows: [string, Period][] = [
    ['Week', 'week'],
    ['Month', 'month'],
    ['Year', 'year'],
  ];
  const labelW = 150;
  const pctW = 160;
  const lineX = pad + labelW;
  const lineW = inner - labelW - pctW;
  rows.forEach(([label, period], k) => {
    const ry = y + k * rowGap;
    const ratio = ratioOf(period);
    ctx.textAlign = 'left';
    ctx.fillStyle = c.fg;
    ctx.font = `400 30px ${SANS}`;
    ctx.fillText(label, pad, ry);
    ctx.fillStyle = c.faint;
    ctx.fillRect(lineX, ry - 10, lineW, 2);
    ctx.fillStyle = c.fg;
    ctx.fillRect(lineX, ry - 10.5, lineW * ratio, 3);
    ctx.fillRect(lineX + lineW * ratio - 1, ry - 20, 2, 22);
    ctx.textAlign = 'right';
    ctx.fillText(`${formatPercent(ratio, 2)}%`, W - pad, ry);
  });
}
