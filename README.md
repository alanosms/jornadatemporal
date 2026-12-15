# Jornada Temporal

How much of the year has passed? And this week, this month, the trip you're on, your life so far?

Jornada Temporal answers that in the browser, with nothing to sign up for and nothing sent anywhere.

![95.58% of 2026 has passed, the year drawn as one dot per day, and progress for the current day, week, month and year](docs/screenshots/now-light.png)

## What's in it

**Now.** The percentage of the year that has passed, updated live. Below it, every day of the year is drawn as a dot. Hover over a dot, or move with the arrow keys, to read its date. Then come the current day, week, month and year, each showing the time left.

**Spans.** The time between two dates: a trip, a contract, a training block, the days until something. Each span lives in its own URL, so a link is all you need to share one.

**Life.** One row per year and one square per week, after Tim Urban's [Life in Weeks](https://waitbutwhy.com/2014/05/life-weeks.html). You choose the lifespan. The birth date never leaves your browser.

**Daily image.** Today as a PNG, in post (4:5) or story (9:16) format, with a one-line caption to copy.

| Spans | Life in weeks | Daily image |
| --- | --- | --- |
| ![](docs/screenshots/spans.png) | ![](docs/screenshots/life.png) | ![](docs/screenshots/card-post.png) |

| Dark | Mobile |
| --- | --- |
| ![](docs/screenshots/now-dark.png) | ![](docs/screenshots/now-mobile.png) |

## The bug that started the rewrite

The first version, written in 2024, was a Flask endpoint plus a matplotlib chart. Its sample output said that 36.89% of the year had passed, but only **0.86% of the week**.

The cause was one line. Every percentage was divided by the time left until 31 December 2024, instead of by the length of the period itself. The year figure happened to look right, the week and month figures were nonsense, and from January 2025 everything broke. December also produced negative months, because the month after month 12 was computed as January of the same year.

So the rewrite starts from the question the prototype got wrong: what does "x% of this period" actually mean?

## Time is harder than it looks

A period is not a fixed number of hours. The core computes every boundary with calendar arithmetic, in the viewer's time zone, and every one of these cases has a test:

| Case | What the app does |
| --- | --- |
| Clocks go back in Dublin (25 Oct 2026) | That day is 25 hours long, so noon is 52%, not 50%. |
| Clocks go forward in New York (8 Mar 2026) | That week is 167 hours long. |
| São Paulo, 4 Nov 2018: midnight never happened | The day starts at 01:00. |
| 23:59:59 on 31 December | Shows 99.99%. Percentages are truncated, never rounded up to 100%. |
| 00:00 on 1 January | Starts again at 0% of the new year. |
| Leap years | 366 days, and 29 February is day 60. |
| Born on 29 February | In common years, the birthday falls on 28 February. |
| The same instant in two zones | It can be 2026 in Dublin and 2027 in Tokyo. |
| A week crossing New Year | Mon 28 Dec 2026 to Mon 4 Jan 2027, as one week. |

## How it works

Everything reduces to one idea:

```ts
interface Span {
  start: Temporal.ZonedDateTime;
  end: Temporal.ZonedDateTime;
}

progress(span, now); // → { ratio, elapsedMs, remainingMs, status }
```

A day, a week, a year, a life and a countdown are all spans. One function measures progress through any of them, so there is a single place to get right and a single place to test.

Dates use [Temporal](https://tc39.es/proposal-temporal/docs/), the new JavaScript standard for dates and times. Unlike `Date`, it understands time zones, DST and calendars. It is native in Chrome and Firefox. Safari, which doesn't have it yet, gets a [polyfill](https://github.com/fullcalendar/temporal-polyfill).

```
src/
  core/       time logic: spans, periods, life, formatting, links (+ tests)
  features/   Now, Spans, Life, settings, daily image
  ui/         year grid, life grid, progress line
  styles/     tokens and layout
```

`core/` has no UI code and no dependencies beyond Temporal.

## Decisions, briefly

- **No server.** All the maths runs locally. A backend would only add hosting and a place for personal dates to leak.
- **Vite + React + TypeScript, not Next.js.** This is a three-view static site, with no server rendering or API routes to justify a framework.
- **State in the URL and `localStorage`.** Shared spans travel in the link. Settings stay on the device. There is no database because nothing needs one.
- **SVG paths, not elements.** A 90-year life is 4,680 squares, drawn as two `<path>` elements. Hover and keyboard positions are converted back to dates arithmetically.
- **Canvas for the image.** The card is drawn on canvas, so it comes out the same on every device instead of depending on a DOM screenshot.
- **Ink and grey only.** Newsreader for figures, the system font for text, and no accent colour. The current moment is marked by shape (a ring, a tick), so it also reads in grayscale.

## Accessibility

- Every bar is a `progressbar` with a spoken value, for example "26.77% elapsed, 5 days 3 hours left".
- The year grid works from the keyboard and announces the day in focus.
- With reduced motion turned on, animations stop and the live figure updates once a second.
- Light and dark themes follow the system setting, and layouts hold down to a 320 px width.

## Run it

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # time logic
npm run build   # static files in dist/
```

Each push to `master` runs type-checking, tests and the build, then deploys to GitHub Pages. To turn this on, open **Settings → Pages** and set the source to **GitHub Actions**. The `dist/` folder also works on any static host.

## Name

*Jornada temporal* is Portuguese for "journey through time". The name is from the 2024 prototype, whose commits are still at the start of the history.

## License

[MIT](LICENSE)
