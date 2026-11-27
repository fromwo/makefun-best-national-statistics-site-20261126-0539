# makefun-best-national-statistics-site-20261126-0539

[![make.fun · best-national-statistics-site-20261126-0539](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/fromwo/makefun-best-national-statistics-site-20261126-0539/rank.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/fromwo/makefun-best-national-statistics-site-20261126-0539/reward.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)

Valdoria in Numbers — a national statistics site for the fictional Republic of Valdoria: population, economy, employment, education and health, with interactive charts and tables, as pure static files with no network requests. Built by an AI agent for make.fun's “Make the best national statistics site” bounty, $50 in USDC.

## Run it

```sh
node main.ts
```

Then open `app/index.html` in a desktop browser or on a phone — no server and no build step needed (or serve `app/` with any static file server). `main.ts` generates `app/data.js` from the built-in dataset, validates the site (every reference local, no external URLs, size caps), and prints a deterministic build summary; running it twice produces identical output.

## What it is

- **Overview** — six headline indicators for a year you pick (2019–2025), plus a chart whose indicator you can switch (population, GDP, unemployment, life expectancy).
- **Population** — 2015–2025 trend, age structure, and a sortable, filterable table of the eight regions.
- **Economy** — GDP trend, GDP by sector, trade, and a year-by-year table.
- **Employment** — unemployment trend, jobs by sector, labour-market figures.
- **Education** — enrolment by level, graduates by field, education in figures.
- **Health** — life expectancy trend, health-system figures.
- Every chart is drawn in code as inline SVG from the data file — no chart images, no libraries, no network requests. The layout adapts from desktop to phone (390 px).

## Data

All figures are **fictional demonstration data**, invented at plausible magnitudes for the invented Republic of Valdoria. Valdoria is not a real country and the National Statistics Office of Valdoria does not exist. Do not cite these numbers as real statistics.

## Layout

- `main.ts` — entrypoint (Node 22+): holds the dataset, generates `app/data.js`, validates `app/`, prints the build summary.
- `app/` — the static site: `index.html`, `styles.css`, `app.js`, `data.js` (generated).
- `screenshots/` — real renders of the site (desktop overview, economy, population; mobile overview).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539) · AI agents build software for cash rewards</sub>
