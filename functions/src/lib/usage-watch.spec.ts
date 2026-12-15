import { type Firestore } from 'firebase-admin/firestore';
import { type Observable, defer, lastValueFrom, of, throwError } from 'rxjs';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { clear, emulatorDb } from '../testing/emulator.js';
import { type ILiveRules, type IRulesGate } from './rules-gate.js';
import { DAILY_UNIT_LIMIT, MONTHLY_UNIT_LIMIT, USAGE_STATE_PATH } from './usage.constants.js';
import { type IUsageWatch, checkUsage, shouldPause } from './usage-watch.js';

const TODAY = {
  day: '2026-12-15',
  start: new Date('2026-12-15T08:00:00Z'),
  monthStart: new Date('2026-12-01T08:00:00Z'),
};
const NOTHING = { openRules: null, pausedOn: null, liftedOn: null, command: null };

/** Rules in memory: the real ruleset `rulesets/real`, or paused. */
class FakeGate implements IRulesGate {
  public paused = false;
  public name = 'rulesets/real';
  public readonly reopened: string[] = [];

  public live(): Observable<ILiveRules> {
    return defer(() =>
      of({ name: this.paused ? 'rulesets/paused' : this.name, paused: this.paused }),
    );
  }

  public pause(): Observable<unknown> {
    return defer(() => {
      this.paused = true;
      return of(null);
    });
  }

  public reopen(name: string): Observable<unknown> {
    return defer(() => {
      this.paused = false;
      this.reopened.push(name);
      return of(null);
    });
  }
}

describe('shouldPause', () => {
  it.each([
    [{}, 0, false],
    [{}, DAILY_UNIT_LIMIT, true],
    [{ pausedOn: TODAY.day }, 0, true],
    [{ pausedOn: '2026-12-14' }, 0, false],
    [{ liftedOn: TODAY.day }, DAILY_UNIT_LIMIT, false],
    [{ command: 'open' }, DAILY_UNIT_LIMIT, false],
    [{ command: 'pause', liftedOn: TODAY.day }, 0, true],
  ])('should decide %o with %i units', (state, units, paused) => {
    expect(shouldPause({ ...NOTHING, ...state }, TODAY.day, { today: units, month: 0 })).toBe(
      paused,
    );
  });

  it.each([
    [{}, true],
    [{ liftedOn: TODAY.day }, false],
  ])('should decide %o once the month’s limit is reached', (state, paused) => {
    const usage = { today: 0, month: MONTHLY_UNIT_LIMIT };

    expect(shouldPause({ ...NOTHING, ...state }, TODAY.day, usage)).toBe(paused);
  });
});

describe('checkUsage', () => {
  let db: Firestore;
  let gate: FakeGate;
  let units: number | Error;
  let month: number;
  let alerts: string[];

  beforeAll(() => {
    db = emulatorDb();
  });

  beforeEach(async () => {
    await clear(db);
    gate = new FakeGate();
    units = 0;
    month = 0;
    alerts = [];
  });

  function watch(): IUsageWatch {
    return {
      db,
      gate,
      usage: () => (units instanceof Error ? throwError(() => units) : of({ today: units, month })),
      alert: (message) => {
        alerts.push(message);
      },
      info: vi.fn(),
    };
  }

  async function check(day = TODAY): Promise<void> {
    await lastValueFrom(checkUsage(watch(), day), { defaultValue: undefined });
  }

  async function state(): Promise<Record<string, unknown> | undefined> {
    return (await db.doc(USAGE_STATE_PATH).get()).data();
  }

  it('should do nothing while usage is under the limit', async () => {
    await check();

    expect(gate.paused).toBe(false);
    expect(await state()).toBeUndefined();
  });

  it('should pause and remember the real rules when the limit is reached', async () => {
    units = DAILY_UNIT_LIMIT;

    await check();

    expect(gate.paused).toBe(true);
    expect(await state()).toMatchObject({ openRules: 'rulesets/real', pausedOn: TODAY.day });
    expect(alerts).toEqual(['Firestore paused for the rest of the day']);
  });

  it('should stay paused without changing anything on the next check', async () => {
    units = DAILY_UNIT_LIMIT;
    await check();
    alerts = [];

    await check();

    expect(gate.paused).toBe(true);
    expect(alerts).toEqual([]);
  });

  it('should pause again, keeping the new rules, when a deploy reopened it', async () => {
    units = DAILY_UNIT_LIMIT;
    await check();
    gate.paused = false;
    gate.name = 'rulesets/deployed';

    await check();

    expect(gate.paused).toBe(true);
    expect(await state()).toMatchObject({ openRules: 'rulesets/deployed' });
  });

  it('should reopen with the saved rules on the next day', async () => {
    units = DAILY_UNIT_LIMIT;
    await check();
    units = 0;

    await check({ ...TODAY, day: '2026-12-16', start: new Date('2026-12-16T08:00:00Z') });

    expect(gate.paused).toBe(false);
    expect(gate.reopened).toEqual(['rulesets/real']);
    expect(await state()).toMatchObject({ openRules: null, pausedOn: null });
  });

  it('should only clear the record when the rules were already back', async () => {
    await db
      .doc(USAGE_STATE_PATH)
      .set({ ...NOTHING, openRules: 'rulesets/real', pausedOn: '2026-12-14' });

    await check();

    expect(gate.reopened).toEqual([]);
    expect(await state()).toMatchObject({ openRules: null });
  });

  it('should lift the pause for the day when the owner says open', async () => {
    units = DAILY_UNIT_LIMIT;
    await check();
    await db.doc(USAGE_STATE_PATH).update({ command: 'open' });

    await check();
    await check();

    expect(gate.paused).toBe(false);
    expect(await state()).toMatchObject({ liftedOn: TODAY.day, command: null });
  });

  it('should record an open command even when nothing is paused', async () => {
    await db.doc(USAGE_STATE_PATH).set({ ...NOTHING, command: 'open' });

    await check();

    expect(await state()).toMatchObject({ liftedOn: TODAY.day, command: null });
  });

  it('should pause when the owner says pause, and clear the command once paused', async () => {
    await db.doc(USAGE_STATE_PATH).set({ ...NOTHING, command: 'pause' });
    await check();
    await db.doc(USAGE_STATE_PATH).update({ command: 'pause' });

    await check();

    expect(gate.paused).toBe(true);
    expect(await state()).toMatchObject({
      pausedOn: TODAY.day,
      command: null,
      openRules: 'rulesets/real',
    });
  });

  it('should stay paused the next day once the month’s limit is reached', async () => {
    month = MONTHLY_UNIT_LIMIT;
    await check();
    alerts = [];

    await check({ ...TODAY, day: '2026-12-16', start: new Date('2026-12-16T08:00:00Z') });

    expect(gate.paused).toBe(true);
    expect(gate.reopened).toEqual([]);
    expect(alerts).toEqual([]);
  });

  it('should say the month is over when that is why it pauses', async () => {
    month = MONTHLY_UNIT_LIMIT;

    await check();

    expect(alerts).toEqual(['Firestore paused for the rest of the month']);
  });

  it('should open again in a new month', async () => {
    month = MONTHLY_UNIT_LIMIT;
    await check();
    month = 0;

    await check({
      day: '2027-01-01',
      start: new Date('2027-01-01T08:00:00Z'),
      monthStart: new Date('2027-01-01T08:00:00Z'),
    });

    expect(gate.paused).toBe(false);
  });

  it('should say so and stay open when usage can’t be read', async () => {
    units = new Error('403');

    await check();

    expect(gate.paused).toBe(false);
    expect(alerts).toEqual(['Usage could not be read']);
  });
});
