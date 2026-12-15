/**
 * The rules released while the app is paused for the day (ADR-0015): every request is refused,
 * with no document read to decide it, so a pause costs nothing however many requests arrive. The
 * real rules come back as they were, from the ruleset saved when the pause began.
 */
export const PAUSED_RULES = `rules_version = '2';
// Paused by the watchUsage function: today's usage limit was reached (ADR-0015).
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
`;
