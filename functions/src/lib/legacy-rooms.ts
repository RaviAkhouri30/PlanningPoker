import { type Firestore, type QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { EMPTY, type Observable, catchError, count, filter, from, map, mergeMap, of } from 'rxjs';
import { CONCURRENCY } from './cleanup.constants.js';
import { type ReportFailure } from './inactive-rooms.js';
import { deleteRoomWithMarker } from './room-deletion.js';

/**
 * A room id since 1.14.2: a slug, a dash and 12 characters of the code alphabet in lower case.
 * The same pattern as `currentRoomId` in firestore.rules and `isCurrentRoomId` in the app.
 */
const CURRENT_ROOM_ID = /^[a-z0-9-]{1,32}-[a-hjkmnp-z2-9]{12}$/;

/** A join code since 1.14.1: four characters, a dash, four more. */
const CURRENT_CODE = /^[A-Z2-9]{4}-[A-Z2-9]{4}$/;

/**
 * @param id The room's id.
 * @param code The room's join code, as stored.
 * @returns Whether the room is from before 1.14.2: a short id or code that can be guessed, so it
 *   is retired (ADR-0017).
 */
export function isLegacyRoom(id: string, code: unknown): boolean {
  return !CURRENT_ROOM_ID.test(id) || typeof code !== 'string' || !CURRENT_CODE.test(code);
}

/**
 * Retires every room from before 1.14.2. Each is deleted with its `deletedRooms` marker, like a
 * moderator's delete, so `eraseDeletedRoom` erases its people, stories, votes and code. Runs once,
 * by hand (`npm run retire:legacy`), never on a schedule.
 *
 * @param db The database.
 * @param dryRun Only count the rooms that would go.
 * @param report Reports a room that could not be deleted; the others carry on.
 * @returns How many legacy rooms were found (and, unless a dry run, deleted).
 */
export function deleteLegacyRooms(
  db: Firestore,
  dryRun: boolean,
  report: ReportFailure,
): Observable<number> {
  const rooms = db.collection('rooms').select('code');
  // A stream, not one read: the rooms never all sit in memory.
  return from(rooms.stream() as unknown as AsyncIterable<QueryDocumentSnapshot>).pipe(
    filter((room) => isLegacyRoom(room.id, room.get('code'))),
    // mergeMap: rooms are independent, so a few are deleted at a time.
    mergeMap(
      (room) =>
        dryRun
          ? of(room)
          : deleteRoomWithMarker(db, room).pipe(
              map(() => room),
              catchError((error: unknown) => {
                report('Retiring a legacy room', error);
                return EMPTY;
              }),
            ),
      CONCURRENCY,
    ),
    count(),
  );
}

/** What `retire:legacy` was asked to do. */
export interface IRetireOptions {
  /** The Firebase project to work on; never guessed. */
  readonly project: string | null;
  /** Delete for real (`--yes`); otherwise only count. */
  readonly apply: boolean;
}

/**
 * @param args The command line after the script's name, e.g. `['--project', 'p', '--yes']`.
 * @returns The options; `project` is `null` when `--project` is missing or has no value.
 */
export function retireOptions(args: readonly string[]): IRetireOptions {
  const at = args.indexOf('--project');
  const project = at === -1 ? undefined : args.at(at + 1);
  return {
    project: project === undefined || project.startsWith('--') ? null : project,
    apply: args.includes('--yes'),
  };
}
