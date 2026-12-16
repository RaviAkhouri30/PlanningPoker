# ADR-0021: Patching vulnerable dependencies, and overrides under firebase-tools

- **Status:** Accepted
- **Date:** 2026-12-17
- **Version:** 1.16.1

## Context

GitHub reported 44 vulnerable dependencies on `main` (4 critical, 28 high, 11 moderate, 1 low);
`npm audit` found 41 in the app and 2 in `api/` (`functions/` had none). CLAUDE.md §10 allows no
high or critical issue. Most came from three places:

- **The `vite` override** pinned 8.3.5, inside the range of a critical advisory (a dev server
  exposed on the network permits remote code execution, `>=8.3.0 <8.3.7`).
- **Dev tools one release behind** (`angular-eslint`, `typescript-eslint`, `eslint`,
  `eslint-plugin-sonarjs`, `firebase-tools`), carrying old `minimatch`, `semver` and friends.
- **`firebase-tools`' own tree.** Even its latest release (15.40.0) depends on `tar` 7 (high: no
  7.x fix exists), and on old majors of `glob`, `uuid`, `rimraf` and `@opentelemetry/core`
  (moderate). `npm audit fix --force` offers only a downgrade to `firebase-tools` 14.

## Decision

1. **Angular moves to 22.3** (framework 22.3.3, build and CLI 22.3.2), whose builder ships the
   patched `vite` 8.3.8; the override follows it to 8.3.8, so one `vite` serves the builder and
   Vitest. Every version touched is pinned exactly (§10).
2. **Dev tools move to their patched releases** in the same major: `angular-eslint` 22.8.0,
   `typescript-eslint` 8.76.0, `eslint` 10.17.0, `eslint-plugin-sonarjs` 4.2.3,
   `firebase-tools` 15.40.0. `npm audit fix` (never `--force`) updates the rest of the lockfiles in
   range, in the app and in `api/`.
3. **Overrides scoped to `firebase-tools`** force the patched majors inside that one package's tree
   only: `tar` 8.1.9, `glob` 14.0.9, `uuid` 11.1.1, `rimraf` 6.1.5, `@opentelemetry/core` 2.12.2.
   `firebase-tools` is a development CLI (emulators, deploys); it never reaches the browser bundle.
   The emulator suites (`test:rules`, `test:functions`, `e2e:firebase`) prove it still runs.
4. **Adapters extend their ports.** `typescript-eslint` 8.73+ adds
   `no-unsafe-class-instance-assignment` to `strict-type-checked`: a value typed as a class must be
   built by that class. Ports are abstract classes (ADR-0002), so the adapters now `extends` them
   instead of `implements`. That's the same contract, now checked by the language too. Specs read the
   Fake file saver through `fakeFileSaver()` (an `instanceof` check) and call guards with the
   router's real snapshot (`routerSnapshot()`), instead of casting object literals.

## Consequences

- `npm audit` shows 0 vulnerabilities in the app, `api/` and `functions/`.
- **Review the `firebase-tools` overrides on every `firebase-tools` upgrade**, and remove each one
  the package adopts itself. A deploy path the emulators don't exercise (Hosting through
  `superstatic`, extensions) could meet an API change in `tar` 8 or `glob` 14; the project deploys
  rules and functions only, both run in the emulator suites.
- npm now holds back install scripts it hasn't been told to trust (`lmdb`, `re2`): `lmdb` is an
  optional build cache for the Angular builder and `re2` is used by the Hosting emulator; the build
  and the emulators used here run without them.
