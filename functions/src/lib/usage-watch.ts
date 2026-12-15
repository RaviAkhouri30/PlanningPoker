import { type Firestore } from 'firebase-admin/firestore';
import { EMPTY, type Observable, catchError, concat, defer, map, of, switchMap } from 'rxjs';
import { type IUsageDay } from './pacific-day.js';
import { type IRulesGate } from './rules-gate.js';
import { DAILY_UNIT_LIMIT, MONTHLY_UNIT_LIMIT, USAGE_STATE_PATH } from './usage.constants.js';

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

/** Firestore use so far, in units. */
export interface IUsage {
  /** Since midnight Pacific. */
  readonly today: number;
  /** Since the first of the month, midnight Pacific. */
  readonly month: number;
}

const NO_USAGE: IUsage = { today: 0, month: 0 };

/** What one check needs. */
export interface IUsageWatch {
  readonly db: Firestore;
  readonly gate: IRulesGate;
  /** Today's and this month's usage. */
  readonly usage: (day: IUsageDay) => Observable<IUsage>;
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

/** @returns Whether this month's use has reached its limit: the pause then lasts the month. */
function monthIsOver(usage: IUsage): boolean {
  return usage.month >= MONTHLY_UNIT_LIMIT;
}

/**
 * @returns Whether the app should be paused now: by the owner's command, today's pause, or the
 *   day's or the month's usage, unless the owner lifted it today.
 */
export function shouldPause(state: IUsageState, day: string, usage: IUsage): boolean {
  if (state.command === UsageCommand.Pause) {
    return true;
  }
  const lifted = state.command === UsageCommand.Open || state.liftedOn === day;
  const over = usage.today >= DAILY_UNIT_LIMIT || monthIsOver(usage);
  return !lifted && (state.pausedOn === day || over);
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
          return of(NO_USAGE);
        }),
        map((usage) => ({ state, usage })),
      ),
    ),
    switchMap(({ state, usage }) => {
      watch.info('Usage today', {
        units: usage.today,
        limit: DAILY_UNIT_LIMIT,
        month: usage.month,
        monthLimit: MONTHLY_UNIT_LIMIT,
      });
      return shouldPause(state, today.day, usage)
        ? pause(watch, state, today.day, usage)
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
  usage: IUsage,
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
          const message = monthIsOver(usage)
            ? 'Firestore paused for the rest of the month'
            : 'Firestore paused for the rest of the day';
          watch.alert(message, { units: usage.today, month: usage.month, day });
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
