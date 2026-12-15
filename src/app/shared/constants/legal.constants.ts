/** Who owns PlanningPoker's code, design and content (see the repository's LICENSE). */
export const COPYRIGHT_HOLDER = 'Ravi Akhouri';

/** The year of first publication, fixed so the notice doesn't change by itself. */
export const COPYRIGHT_YEAR = 2026;

/** The notice shown at the foot of every page. */
export const COPYRIGHT_NOTICE = `© ${String(COPYRIGHT_YEAR)} ${COPYRIGHT_HOLDER}. All rights reserved.`;

/** When the terms were last changed, as shown on the terms page. */
export const TERMS_UPDATED = '14 December 2026';

/** When the privacy policy was last changed, as shown on its page. */
export const PRIVACY_UPDATED = '16 December 2026';

/**
 * The version of the terms and privacy policy a guest accepts. Change it only when either changes
 * in a way people should agree to again: everyone is then asked once more, by the join page or the
 * room's dialog. A privacy change that only informs updates `PRIVACY_UPDATED` alone (ADR-0018).
 */
export const TERMS_VERSION = '2026-12-14';

/** Where to write about privacy, or to have data deleted. */
export const CONTACT_EMAIL = 'contact@planningpoker.in';

/** The country PlanningPoker is run from. */
export const OPERATOR_COUNTRY = 'India';

/** Months without use before a room is deleted (mirrors functions/src/lib/cleanup.constants.ts). */
export const INACTIVE_MONTHS = 12;
