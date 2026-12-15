# Jornada Temporal

See how much of the day, week, month and year has passed, follow the time between two dates, and look at a life in weeks.

It runs in the browser. There is no account, no server and no tracking.

![The Now view: 95.58% of 2026 has passed, the year as a dot grid, and progress lines for day, week, month and year](docs/screenshots/now-light.png)

## What it does

**Now.** How much of the year has passed, updated live. The year is drawn as a grid with one dot per day, like a contribution graph, and you can move through it with the pointer or the arrow keys. Below it are the current day, week, month and year, each with the time left.

**Spans.** The time between two dates: a trip, a project, a deadline. A countdown is the same thing. Each span is stored in its own URL, so it can be shared without a backend. It can follow each viewer's time zone or use a fixed one.

**Life.** One row per year of life and one square per week, based on the [Life Calendar](https://waitbutwhy.com/2014/05/life-weeks.html). The birth date is stored only in the browser.

**Daily image.** Save today as a PNG in 4:5 or 9:16, with a short caption to copy.

| Spans | Life in weeks | Daily image |
| --- | --- | --- |
| ![Spans](docs/screenshots/spans.png) | ![Life in weeks](docs/screenshots/life.png) | ![Daily image](docs/screenshots/card-post.png) |

| Dark theme | Mobile |
| --- | --- |
| ![Dark theme](docs/screenshots/now-dark.png) | ![Mobile](docs/screenshots/now-mobile.png) |

## Run it locally

Requires Node.js 20 or later.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # core time calculations
npm run build      # static site in dist/
```

## Getting time right

Measuring elapsed time has more edge cases than it seems. These are the ones the core handles, each covered by a test in [`src/core/core.test.ts`](src/core/core.test.ts):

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
| **Canvas for the daily image** | Drawing directly on canvas, instead of screenshotting the DOM, gives crisp output that is identical on every device. |
| **Hash routing, `localStorage`, URL state** | With three views, a router dependency isn't needed. Hash URLs work on any static host. Storage access is guarded, so the app still works where storage is blocked. |
| **Plain CSS with custom properties** | The design is a handful of tokens. A utility framework would add more than it saves here. |
| **Two typefaces, no colour** | Newsreader (self-hosted) for figures and headings, the system font for everything else. The interface uses ink and two greys; the current moment is marked by shape (a ring, a tick) rather than by an accent colour. |

## Accessibility

- Every visualisation has a text equivalent: progress bars use `role="progressbar"` with a spoken value such as "26.77% elapsed, 5 days 3 hours left".
- The year grid is keyboard-explorable, with a live readout.
- `prefers-reduced-motion` turns off all animation and slows the live counter to once per second.
- Light and dark themes follow the system setting by default. Layouts hold down to a 320 px width.
- Ticking pauses while the tab is hidden.

## Project structure

```
src/
  core/        span, periods, life, formatting, shareable links (+ tests)
  features/    Now, Spans, Life, settings, daily image
  ui/          YearGrid, LifeGrid, ProgressLine, Figure
  styles/      design tokens and global styles
```

## Deploy

Pushing to `master` runs type-checking, tests and the build, then deploys to GitHub Pages. To enable this, go to **Settings → Pages → Source** and select **GitHub Actions**. The `dist/` folder also works as-is on Cloudflare Pages, Netlify or any static host.

## Origins

This project started in 2024 as a small Python script: a Flask endpoint plus a matplotlib bar chart, under the Portuguese name *jornada temporal* ("temporal journey"). The prototype measured every period against the end of 2024, so its numbers drifted further from the truth each day. It was rewritten from scratch with correctness as the starting point. The original commits are kept in the history.

## License

[MIT](LICENSE)
