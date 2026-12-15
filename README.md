# jornada temporal

A quiet, private way to see time pass: the day, week, month and year in progress, the spans you care about, and your life in weeks.

Everything runs in your browser. There is no account, no server and no tracking.

![The Now view: 95.58% of 2026 has passed, the year as a dot grid, and progress lines for day, week, month and year](docs/screenshots/now-dark.png)

## What it does

**Now.** How much of the year has passed, with the last decimal still moving. The year is drawn as a contribution-style grid with one dot per day. You can explore it with the pointer or the arrow keys. Beneath it, hairline progress bars show the current day, week, month and year, each with the time left.

**Spans.** Any stretch of time with a start and an end: a trip, a project, a season. A countdown is simply a span you are already inside of. Each span is encoded in its URL, so you can share one without a backend. A span can follow each viewer's own time zone, or be pinned to one zone.

**Life.** The Life Calendar idea: each row is a year of age and each mark is a week. Your birth date is stored only in your browser.

**Daily card.** Export today as a PNG in 4:5 (feed) or 9:16 (story), with a caption ready to paste.

| Spans | Life in weeks | Daily card |
| --- | --- | --- |
| ![Spans](docs/screenshots/spans-dark.png) | ![Life in weeks](docs/screenshots/life-dark.png) | ![Daily card](docs/screenshots/card-post.png) |

Light theme and mobile:

| Light | Mobile |
| --- | --- |
| ![Light theme](docs/screenshots/now-light.png) | ![Mobile](docs/screenshots/now-mobile.png) |

## Run it locally

Requires Node.js 20 or later.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # core time calculations
npm run build      # static site in dist/
```

## Getting time right

Measuring the passage of time sounds trivial, but it isn't. These are the cases the core handles, and each one is covered by a test in [`src/core/core.test.ts`](src/core/core.test.ts):

- **Daylight saving time.** In Dublin, 29 March 2026 is 23 hours long and 25 October is 25 hours long. On that October day, noon is 52% of the way through, not 50%. Period boundaries come from calendar arithmetic on dates, never from adding fixed hours.
- **Midnight that doesn't exist.** When São Paulo's DST began on 4 November 2018, the clock jumped from 00:00 to 01:00. That day starts at 01:00.
- **Leap years.** Years can have 366 days, and February can have 29. Someone born on 29 February has a birthday on 28 February in common years.
- **Boundaries.** Periods are half-open intervals. At 23:59:59 on 31 December the year reads `99.99%`, and at 00:00 on 1 January it starts again at `0%` in the new year.
- **Rounding.** Percentages are truncated, never rounded, so `100%` only appears once something is actually over.
- **Weeks.** Weeks can start on Monday (ISO) or Sunday, and they cross year boundaries freely.
- **Time zones.** The same instant can be 2026 in Dublin and 2027 in Tokyo.

## Technical decisions

| Decision | Why |
| --- | --- |
| **Client-side only** | All the maths is local. A server would add cost and a deploy target, and would make a birth date leave the device. |
| **Vite + React + TypeScript** | Small, fast static build. Next.js was considered and left out: there is no server rendering, no API and no per-page SEO to justify it. |
| **[Temporal](https://tc39.es/proposal-temporal/docs/)** | The new standard date/time API models time zones, DST and calendars correctly, unlike `Date`. The app uses the native implementation where it exists (Chrome, Firefox) and [`temporal-polyfill`](https://github.com/fullcalendar/temporal-polyfill) elsewhere (Safari, for now). |
| **One primitive: `Span`** | A day, a week, a life and a countdown are all `{ start, end }`. One `progress(span, now)` function serves every view. |
| **`src/core` has no UI code** | The core is pure, framework-free TypeScript, which makes it easy to test and to reuse. |
| **SVG paths for grids** | The year (365 dots) and a 90-year life (4,680 cells) are drawn as a few `<path>` elements. Pointer and keyboard positions are mapped back to dates arithmetically. |
| **Canvas for the daily card** | Drawing directly on canvas, instead of screenshotting the DOM, gives crisp output that is identical on every device. |
| **Hash routing, `localStorage`, URL state** | With three views, a router dependency isn't needed. Hash URLs work on any static host. Storage access is guarded, so the app still works where storage is blocked. |
| **Plain CSS with custom properties** | The design is a handful of tokens. A utility framework would add more than it saves here. |

## Accessibility

- Every visualisation has a text equivalent: progress bars use `role="progressbar"` with a spoken value such as "26.77% elapsed, 5 days 3 hours left".
- The year grid is keyboard-explorable, with a live readout.
- `prefers-reduced-motion` turns off all animation and slows the live counter to once per second.
- The app works in light and dark themes, follows the system setting by default, and remains usable down to a 320 px width.
- Ticking pauses while the tab is hidden.

## Project structure

```
src/
  core/        span, periods, life, formatting, shareable links (+ tests)
  features/    Now, Spans, Life, settings, daily card
  ui/          YearGrid, LifeGrid, ProgressLine, Figure
  styles/      design tokens and global styles
```

## Deploy

Pushing to `master` runs type-checking, tests and the build, then deploys to GitHub Pages. To enable this, go to **Settings → Pages → Source** and select **GitHub Actions**. The `dist/` folder also works as-is on Cloudflare Pages, Netlify or any static host.

## Origins

This project started in 2024 as a small Python script: a Flask endpoint plus a matplotlib bar chart, under the Portuguese name *jornada temporal* ("temporal journey"). The prototype measured every period against the end of 2024, so its numbers drifted further from the truth each day. It was rewritten from scratch with correctness as the starting point. The original commits are kept in the history.

## License

[MIT](LICENSE)
