# Security Policy

## Scope

Age Calculator is a static, client-side web application with no backend, no user accounts, no database, and no analytics or outbound requests (beyond loading the Geist font from Google Fonts, and `temporal-polyfill` on browsers without native `Temporal`). All calculations and photo card rendering happen locally in the browser.

## Reporting a vulnerability

If you find a security issue (for example, an XSS vector in URL parameter handling), please open a private security advisory on GitHub or report it via the repository's [issue tracker](https://github.com/naimulnashid/age-calculator/issues) without including sensitive details publicly.
