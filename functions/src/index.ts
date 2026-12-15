import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getSecurityRules } from 'firebase-admin/security-rules';
import { logger, setGlobalOptions } from 'firebase-functions';
import { onDocumentDeleted } from 'firebase-functions/firestore';
import { onSchedule } from 'firebase-functions/scheduler';
import { type Observable, forkJoin, ignoreElements, lastValueFrom, tap } from 'rxjs';
import {
  CLEANUP_SCHEDULE,
  CLEANUP_TIMEOUT_SECONDS,
  CLEANUP_TIME_ZONE,
  MAX_INSTANCES,
  REGION,
  inactiveSince,
  quotaExpiry,
} from './lib/cleanup.constants.js';
import { deleteOldQuotas } from './lib/guest-quotas.js';
import { deleteInactiveGuests } from './lib/inactive-guests.js';
import { deleteInactiveRooms } from './lib/inactive-rooms.js';
import { usageDay } from './lib/pacific-day.js';
import { eraseRoom, eraseVotes } from './lib/room-eraser.js';
import { FirebaseRulesGate } from './lib/rules-gate.js';
import { USAGE_SCHEDULE } from './lib/usage.constants.js';
import { googleApiGet, measureUsage } from './lib/usage-meter.js';
import { checkUsage } from './lib/usage-watch.js';

initializeApp();
setGlobalOptions({ maxInstances: MAX_INSTANCES });

/** The runtime wants a Promise (CLAUDE.md §7 exception); this is the only place that leaves RxJS. */
function finished(work$: Observable<unknown>): Promise<void> {
  return lastValueFrom(work$.pipe(ignoreElements()), { defaultValue: undefined });
}

/** A room was deleted, by its moderator or the daily clean-up: erase everything under it. */
export const eraseDeletedRoom = onDocumentDeleted(
  // retry: a failure part way is run again, so nothing is left behind.
  { document: 'rooms/{roomId}', region: REGION, retry: true },
  (event) => finished(eraseRoom(getFirestore(), event.params.roomId, event.data?.get('code'))),
);

/** Someone left a room (or it was deleted, when there is nothing left to find): erase their votes. */
export const eraseLeaversVotes = onDocumentDeleted(
  { document: 'rooms/{roomId}/participants/{uid}', region: REGION, retry: true },
  (event) => finished(eraseVotes(getFirestore(), event.params.roomId, event.params.uid)),
);

/** Every day: delete the rooms and guest accounts nobody has used for `INACTIVE_MONTHS`. */
export const deleteInactiveData = onSchedule(
  {
    schedule: CLEANUP_SCHEDULE,
    timeZone: CLEANUP_TIME_ZONE,
    region: REGION,
    timeoutSeconds: CLEANUP_TIMEOUT_SECONDS,
  },
  () => {
    const cutoff = inactiveSince(new Date());
    const report = (context: string, error: unknown): void => {
      logger.error(context, error);
    };
    return finished(
      forkJoin({
        rooms: deleteInactiveRooms(getFirestore(), cutoff, report),
        guests: deleteInactiveGuests(getAuth(), cutoff),
        quotas: deleteOldQuotas(getFirestore(), quotaExpiry(new Date())),
      }).pipe(
        tap((deleted) => {
          // Counts only: no ids or names in the logs.
          logger.info('Deleted inactive data', deleted);
        }),
      ),
    );
  },
);

/**
 * Every five minutes: adds up today's and this month's Firestore use. Past the daily limit it
 * pauses the app until Firestore's next day, past the monthly limit until the next month, by
 * releasing rules that refuse everything (ADR-0015, ADR-0016).
 */
export const watchUsage = onSchedule(
  { schedule: USAGE_SCHEDULE, region: REGION, retryCount: 0 },
  () => {
    const project = process.env['GCLOUD_PROJECT'] ?? '';
    const get = googleApiGet();
    return finished(
      checkUsage(
        {
          db: getFirestore(),
          gate: new FirebaseRulesGate(getSecurityRules()),
          usage: (day) => {
            const now = new Date();
            return forkJoin({
              today: measureUsage(get, project, day.start, now),
              month: measureUsage(get, project, day.monthStart, now),
            });
          },
          // ERROR is what the owner's log alert emails.
          alert: (message, details) => {
            logger.error(message, details);
          },
          info: (message, details) => {
            logger.info(message, details);
          },
        },
        usageDay(new Date()),
      ),
    );
  },
);
