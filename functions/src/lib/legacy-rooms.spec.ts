import { type Firestore, Timestamp } from 'firebase-admin/firestore';
import { lastValueFrom } from 'rxjs';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { clear, emulatorDb, seedRoom } from '../testing/emulator.js';
import { deleteLegacyRooms, isLegacyRoom, retireOptions } from './legacy-rooms.js';

const USED = new Date('2026-12-01T09:00:00Z');
const CURRENT = 'sprint-42-x7k2qpm4hd9w';
const CURRENT_CODE = 'X7K2-92QP';

describe('legacy rooms', () => {
  let db: Firestore;

  beforeAll(() => {
    db = emulatorDb();
  });

  beforeEach(async () => {
    await clear(db);
    await seedRoom(db, 'sprint-42-x7k2qp', USED);
    await db.doc('rooms/sprint-42-x7k2qp').update({ code: 'X7K2-92' });
    await seedRoom(db, CURRENT, USED);
    await db.doc(`rooms/${CURRENT}`).update({ code: CURRENT_CODE });
  });

  async function exists(id: string): Promise<boolean> {
    return (await db.doc(`rooms/${id}`).get()).exists;
  }

  it('should tell a room from before 1.14.2 by its id or its code', () => {
    expect(isLegacyRoom('sprint-42-x7k2qp', 'X7K2-92')).toBe(true);
    expect(isLegacyRoom('sprint-42-x7k2qp', CURRENT_CODE)).toBe(true);
    expect(isLegacyRoom(CURRENT, 'X7K2-92')).toBe(true);
    expect(isLegacyRoom(CURRENT, undefined)).toBe(true);
    expect(isLegacyRoom(CURRENT, CURRENT_CODE)).toBe(false);
  });

  it('should only count the legacy rooms in a dry run', async () => {
    await expect(lastValueFrom(deleteLegacyRooms(db, true, vi.fn()))).resolves.toBe(1);

    expect(await exists('sprint-42-x7k2qp')).toBe(true);
  });

  it('should delete the legacy rooms with their marker, and keep the current ones', async () => {
    await expect(lastValueFrom(deleteLegacyRooms(db, false, vi.fn()))).resolves.toBe(1);

    expect(await exists('sprint-42-x7k2qp')).toBe(false);
    expect(await exists(CURRENT)).toBe(true);
    expect((await db.doc('deletedRooms/sprint-42-x7k2qp').get()).get('deletedAt')).toBeInstanceOf(
      Timestamp,
    );
  });

  it('should report a room that fails and carry on with the others', async () => {
    await seedRoom(db, 'room-abcdef', USED);
    const commit = vi
      .spyOn(Object.getPrototypeOf(db.batch()) as { commit: () => Promise<unknown> }, 'commit')
      .mockRejectedValueOnce(new Error('contention'));
    const report = vi.fn();

    await expect(lastValueFrom(deleteLegacyRooms(db, false, report))).resolves.toBe(1);

    expect(report).toHaveBeenCalledTimes(1);
    commit.mockRestore();
  });

  it('should read the project and --yes from the command line, and never guess a project', () => {
    expect(retireOptions(['--project', 'demo', '--yes'])).toEqual({ project: 'demo', apply: true });
    expect(retireOptions(['--project', 'demo'])).toEqual({ project: 'demo', apply: false });
    expect(retireOptions(['--yes'])).toEqual({ project: null, apply: true });
    expect(retireOptions(['--project', '--yes'])).toEqual({ project: null, apply: true });
    expect(retireOptions(['--project'])).toEqual({ project: null, apply: false });
  });
});
