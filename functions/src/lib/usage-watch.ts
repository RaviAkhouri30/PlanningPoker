import { type Firestore } from 'firebase-admin/firestore';
import { EMPTY, type Observable, catchError, concat, defer, map, of, switchMap } from 'rxjs';
import { type IUsageDay } from './pacific-day.js';
import { type IRulesGate } from './rules-gate.js';
import { DAILY_UNIT_LIMIT, USAGE_STATE_PATH } from './usage.constants.js';

/** What the owner may type in `system/usageWatch.command`, in the Firebase console. */
export enum UsageCommand {
  /** Pause now, for the rest of the day. */
  Pause = 'pause',
  /** Lift today's pause and don't pause again today. */
  Open = 'open',
}

/** `system/usageWatch`: the function's record of the pause. */
export interface IUsageState {
  /** The real ruleset to bring back, while paused. */
  readonly openRules: string | null;
  readonly pausedOn: string | null;
  readonly liftedOn: string | null;
  readonly command: string | null;
}

/** What one check needs. */
export interface IUsageWatch {
  readonly db: Firestore;
  readonly gate: IRulesGate;
  /** Today's usage in units, from midnight Pacific. */
  readonly usage: (day: IUsageDay) => Observable<number>;
  /** Logged at ERROR, which the owner's alert emails. */
  readonly alert: (message: string, details: object) => void;
  readonly info: (message: string, details: object) => void;
}

const NO_STATE: IUsageState = { openRules: null, pausedOn: null, liftedOn: null, command: null };

function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function readState(db: Firestore): Observable<IUsageState> {
  return defer(() => db.doc(USAGE_STATE_PATH).get()).pipe(
    map((snapshot) => ({
      openRules: text(snapshot.get('openRules')),
      pausedOn: text(snapshot.get('pausedOn')),
      liftedOn: text(snapshot.get('liftedOn')),
      command: text(snapshot.get('command')),
    })),
  );
}

/**
 * @returns Whether the app should be paused now: by the owner's command, or today's pause or
 *   usage, unless the owner lifted it today.
 */
export function shouldPause(state: IUsageState, day: string, units: number): boolean {
  if (state.command === UsageCommand.Pause) {
    return true;
  }
  const lifted = state.command === UsageCommand.Open || state.liftedOn === day;
  return !lifted && (state.pausedOn === day || units >= DAILY_UNIT_LIMIT);
}

/**
 * One check: reads today's usage and pauses the app or brings it back. The saved state is
 * written before the rules change, so a run that fails half way is put right by the next one.
 */
export function checkUsage(watch: IUsageWatch, today: IUsageDay): Observable<unknown> {
  return readState(watch.db).pipe(
    switchMap((state) =>
      watch.usage(today).pipe(
        // Usage unreadable: say so, and decide on the saved state alone (fail open).
        catchError((error: unknown) => {
          watch.alert('Usage could not be read', { error: String(error) });
          return of(0);
        }),
        map((units) => ({ state, units })),
      ),
    ),
    switchMap(({ state, units }) => {
      watch.info('Usage today', { units, limit: DAILY_UNIT_LIMIT });
      return shouldPause(state, today.day, units)
        ? pause(watch, state, today.day, units)
        : open(watch, state, today.day);
    }),
  );
}

function save(watch: IUsageWatch, state: IUsageState): Observable<unknown> {
  return defer(() => watch.db.doc(USAGE_STATE_PATH).set(state));
}

function pause(
  watch: IUsageWatch,
  state: IUsageState,
  day: string,
  units: number,
): Observable<unknown> {
  const paused: IUsageState = { ...state, pausedOn: day, liftedOn: null, command: null };
  return watch.gate.live().pipe(
    switchMap((live) => {
      if (live.paused) {
        return state.command === null
          ? EMPTY
          : save(watch, { ...paused, openRules: state.openRules });
      }
      // Not paused yet, or a deploy brought new rules in: those are the ones to bring back.
      return concat(
        save(watch, { ...paused, openRules: live.name }),
        watch.gate.pause(),
        defer(() => {
          watch.alert('Firestore paused for the rest of the day', {
            units,
            limit: DAILY_UNIT_LIMIT,
            day,
          });
          return EMPTY;
        }),
      );
    }),
  );
}

function open(watch: IUsageWatch, state: IUsageState, day: string): Observable<unknown> {
  const lifted = state.command === UsageCommand.Open || state.liftedOn === day;
  const next: IUsageState = { ...NO_STATE, liftedOn: lifted ? day : null };
  if (state.openRules === null) {
    return state.command === null ? EMPTY : save(watch, next);
  }
  const saved = state.openRules;
  return concat(
    // A deploy during the pause has already brought rules back: then only the record is cleared.
    watch.gate.live().pipe(switchMap((live) => (live.paused ? watch.gate.reopen(saved) : EMPTY))),
    save(watch, next),
    defer(() => {
      watch.info('Firestore reopened', { day, rules: saved });
      return EMPTY;
    }),
  );
}
