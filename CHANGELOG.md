# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- Optimized responsive smartphone layout for FHD+ (`1080×2400`, `360–412px` CSS width) screens with `width=device-width, initial-scale=1`, touch-friendly `42–44px` controls, stacked cards and milestone rows, and mobile-fitted Share Card dialog.

## [1.0.0] - 2026-12-14

### Added
- Exact chronological age calculator built on the Onyx design system (teal accent, true-black dark and `#e6e6ea` light themes) using location-agnostic `Temporal` calendar arithmetic.
- ISO `YYYY-MM-DD` digits-only date inputs with auto-hyphens and click-to-select segments, plus an optional 24-hour birth time toggle.
- Live-ticking total days, weeks, hours, minutes, and seconds lived, plus a next-birthday countdown and progress bar with leap-year Feb 29 handling.
- 10 clickable round-number life milestones (`1,000 days` through `25,000 days`, `100,000 hours`, `500M / 1B / 2B seconds`) and next 10 upcoming birthday weekdays.
- Fun statistics: age-bracketed heartbeats and breaths (piecewise clinical averages across 6 life stages, ticking live), world average life expectancy progress (`73.8` years, UN WPP 2024 / 2026 global average), generation classification, and age on 7 other planets (Mercury through Neptune with clickable next planetary birthdays).
- **Compare** tab for exact age difference between two dates plus the **2× age milestone**.
- Client-side shareable photo card generator (`Square 1:1`, `Wide 16:9`, `Story 9:16`, Dark & Light themes) with optional name, PNG download, clipboard image copy, and native Web Share API support.
- Custom teal hourglass favicon (`icon.svg` + multi-size `favicon.ico`) and GitHub Actions CI verification.
