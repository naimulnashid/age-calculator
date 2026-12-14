# Contributing

Contributions, bug reports, and calendar edge-case tests are welcome.

## Opening an issue

- For bugs, include the entered dates (`YYYY-MM-DD`), active tab (`Age` or `Compare`), browser, and what looked wrong.

## Submitting a pull request

1. Fork the repository and create a branch from `main`.
2. Keep the app dependency-free (plain HTML, CSS, and ES modules) and follow the Onyx token stylesheet (`onyx.css`) without adding raw color literals in component rules.
3. Run the calculation verification check before opening a pull request:
   ```bash
   node --harmony-temporal -e "import('./age.js').then(({parseISODate, calculateAge, compareAges}) => { const r = calculateAge(parseISODate('1998-09-09'), parseISODate('2026-12-14')); if (r.totalDays !== 10323 || r.milestones.length !== 10) process.exit(1); console.log('OK', r.years, r.totalDays, r.milestones.length); })"
   ```
4. Verify your changes in both dark and light themes with zero console errors.
