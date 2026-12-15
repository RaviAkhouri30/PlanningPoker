import { defineConfig } from 'vitest/config';

/** Same threshold as the site (CLAUDE.md §9). */
const COVERAGE_MINIMUM = 90;

/** Needs the Firestore and Auth emulators: run through `npm run test:functions` at the root. */
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    // One emulator database is shared, so files must not clear it under each other.
    fileParallelism: false,
    testTimeout: 20_000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // scripts/: one-off entry points run by hand; their logic lives in lib/ and is tested there.
      exclude: ['src/**/*.spec.ts', 'src/testing/**', 'src/scripts/**'],
      reporter: ['text-summary'],
      thresholds: {
        statements: COVERAGE_MINIMUM,
        branches: COVERAGE_MINIMUM,
        functions: COVERAGE_MINIMUM,
        lines: COVERAGE_MINIMUM,
      },
    },
  },
});
