# <img src="icon.svg" alt="Age Calculator app icon: teal rounded hourglass tile" width="40" height="40" align="absmiddle"> Age Calculator

[![CI](https://github.com/naimulnashid/age-calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/naimulnashid/age-calculator/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/naimulnashid/age-calculator)](https://github.com/naimulnashid/age-calculator/releases/latest)
[![MIT license](https://img.shields.io/github/license/naimulnashid/age-calculator)](LICENSE)
[![Website](https://img.shields.io/badge/website-live-00756a)](https://age-calculator-19z.pages.dev)

A fast, local-only chronological age calculator built on location-agnostic `Temporal` calendar math. Enter any date of birth to inspect exact years, months, days, live time units, round-number life milestones, age-bracketed heartbeats and breaths, planetary ages, two-person age differences, and generate a shareable social photo card.

> **Status:** complete, usable as a standalone static site. Requires no backend, database, or signup; serve the repository root with any static HTTP server.

## Screenshots

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/overview-light.png">
  <img src="docs/screenshots/overview-dark.png" alt="Age Calculator showing exact age, live time units, 10 life milestones, next 10 upcoming birthdays, age-bracketed life estimates, and planetary ages in Onyx teal dark and light themes" width="100%">
</picture>

*Captured at `?dob=1998-09-09` in both Onyx dark and light themes.*

## Features

- **Exact chronological age & live clock:** Computes exact years, months, and days with leap-year (`Feb 29`) handling, plus live-ticking total days, weeks, hours, minutes, and seconds when *As of* is set to today.
- **ISO `YYYY-MM-DD` date inputs, calendar picker & optional 24-hour birth time:** Digits-only segmented inputs with auto-hyphens and auto-advance, plus a one-tap calendar picker icon inside each field and an editable *As of* date.
- **Milestones & upcoming birthdays:** 10 clickable round-number milestones (`1,000`–`25,000` days, `100,000` hours, `500M` / `1B` / `2B` seconds) with the next upcoming milestone highlighted, paired with your next 10 birthday weekdays; clicking any row smoothly previews that date.
- **Life estimates & planetary ages:**
  - **Age-bracketed heartbeats & breaths** integrated piecewise across 6 clinical resting life stages (`0–1y`, `1–3y`, `3–6y`, `6–12y`, `12–18y`, `18+`), ticking live.
  - **World life expectancy progress** against the UN World Population Prospects 2024 (`73.8` years, 2026 global average).
  - **Generation classification** with exact birth-year range.
  - **Age on 7 other planets** (Mercury through Neptune with geometric planet glyphs and NASA sidereal orbital periods) with clickable next planetary birthday dates.
- **Compare ages tab:** Exact age gap between two people, total days apart, proportional 4-point visual timeline, and the **2× age milestone**.
- **Installable PWA & shareable photo card:** Includes a Web App Manifest (`manifest.webmanifest`) and lightweight app-shell service worker (`sw.js`) for offline use, plus a client-side Canvas photo card (`Square 1:1`, `Wide 16:9`, `Story 9:16` in Light & Dark themes) with optional name, PNG download, clipboard copy, and native Web Share.
- **Zero runtime dependencies:** Plain HTML, CSS (`onyx.css` with `data-accent="teal"`), and vanilla ES modules.

## Installation and getting started

No build step or package installation is required—serve the repository root with any static HTTP server (needed for ES modules).

```bash
git clone https://github.com/naimulnashid/age-calculator.git
cd age-calculator
npx serve .
```

Open the printed local URL in your browser.

## Configuration

No configuration needed.

## Usage

1. Enter a **Date of birth** in `YYYY-MM-DD` format (and optionally toggle **Birth time** for 24-hour precision or change **As of** to inspect any past/future date).
2. Click any row in **Milestones**, **Upcoming birthdays**, or **Age on other planets** to preview your age on that date, then click **Today** to return to the live clock.
3. Switch to the **Compare** tab in the top bar to compare two dates of birth and find the exact **2× age milestone**.
4. Use **Copy result** in the top bar to copy a one-line summary, or click **Share card** in the hero card to customize and download/share a PNG photo card.
5. Deep-link directly via URL parameters, e.g. `?dob=1998-09-09&asof=2026-01-25` or `?tab=compare&a=1995-05-10&b=1999-11-22`.

## Tech stack and architecture

Plain HTML, CSS (`onyx.css` design tokens with `data-accent="teal"`), and vanilla ES modules (`age.js`, `app.js`, `card.js`). Calendar math uses the native `Temporal` API (`PlainDate`, `PlainTime`, `PlainDateTime`, `ZonedDateTime`), dynamically loading `temporal-polyfill` only on browsers without native support.

```mermaid
flowchart LR
  Inputs[ISO Date & Time Inputs] --> App[app.js]
  App --> Engine[age.js Temporal Math]
  Engine --> App
  Engine --> Card[card.js Canvas PNG]
  Onyx[onyx.css + styles.css] --> UI[index.html]
  App --> UI
  Card --> UI
```

## Security and privacy

All calculations, URL parsing, and photo card rendering happen locally in the browser. The app stores only your theme choice (`onyx.theme.v1`) and last entered dates in `localStorage`, collects no analytics, and sends no user input (including names typed into the photo card) to any server. External requests are limited to the Geist font from Google Fonts (and `temporal-polyfill` from `esm.sh` on browsers without native `Temporal`).

For vulnerability reporting and scope, see [SECURITY.md](SECURITY.md).

## Development

Run commands from the repository root (`age-calculator/`) in PowerShell or bash (Node.js 24+ for `--harmony-temporal`):

```bash
node --harmony-temporal -e "import('./age.js').then(({parseISODate, calculateAge}) => { const r = calculateAge(parseISODate('1998-09-09'), parseISODate('2026-12-14')); console.log(r.years + 'y', r.totalDays + 'd', r.milestones.length + ' milestones'); })"
```

## Contributing, license and support

- **Contributing:** See [CONTRIBUTING.md](CONTRIBUTING.md).
- **License:** [MIT](LICENSE) — © 2026 Naimul Nashid.
- **Support:** Report bugs or suggest improvements in the [issue tracker](https://github.com/naimulnashid/age-calculator/issues).
