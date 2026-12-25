# Security

Wada Lab is a static website. It has no accounts, no server and no analytics, and it makes no network requests after the page loads. The only data it keeps is your theme and the palettes you save, in your own browser (`localStorage`).

If you find a security problem, please open a private report using GitHub's "Report a vulnerability" button on the repository's Security tab, or open an issue if it is not sensitive. Reports are read, but this is a personal project, so there is no guaranteed response time.

What the app does to stay safe is written down in `WADA-LAB.md`, section 7.1, and checked by the tests in `src/lib/security.test.ts` and `e2e/app.e2e.mjs`.
