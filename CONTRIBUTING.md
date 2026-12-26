# Contributing

Contributions, bug reports, and calendar edge-case tests are welcome.

## Opening an issue

- For bugs, include the entered dates (`YYYY-MM-DD`), active tab (`Age` or `Compare`), browser, and what looked wrong.

## Submitting a pull request

1. Fork the repository and create a branch from `main`.
2. Keep the app dependency-free (plain HTML, CSS, and ES modules) and follow the Onyx token stylesheet (`onyx.css`) without adding raw color literals in component rules.
3. Run the tests before opening a pull request, and add one for any change to `age.js`:
   ```bash
   node --harmony-temporal --test "tests/*.test.mjs"
   ```
4. Verify your changes in both dark and light themes with zero console errors.
