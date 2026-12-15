import { type Firestore, Timestamp } from 'firebase-admin/firestore';
import { lastValueFrom } from 'rxjs';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { clear, emulatorDb, seedRoom } from '../testing/emulator.js';
import { deleteInactiveRooms } from './inactive-rooms.js';

const CUTOFF = new Date('2025-12-14T03:00:00Z');
const OLD = new Date('2025-12-13T09:00:00Z');
const RECENT = new Date('2025-12-15T09:00:00Z');

describe('deleteInactiveRooms', () => {
  let db: Firestore;

  beforeAll(() => {
    db = emulatorDb();
  });

  beforeEach(async () => {
    await clear(db);
  });

  async function exists(id: string): Promise<boolean> {
    return (await db.doc(`rooms/${id}`).get()).exists;
  }

  it('should delete only the rooms nobody has used since the cutoff', async () => {
    await seedRoom(db, 'old', OLD);
    await seedRoom(db, 'recent', RECENT);

    await expect(lastValueFrom(deleteInactiveRooms(db, CUTOFF, vi.fn()))).resolves.toBe(1);

    expect(await exists('old')).toBe(false);
    expect(await exists('recent')).toBe(true);
  });

  it('should mark a deleted room so nobody can create it again before it is erased', async () => {
    await seedRoom(db, 'old', OLD);

    await lastValueFrom(deleteInactiveRooms(db, CUTOFF, vi.fn()));

    expect((await db.doc('deletedRooms/old').get()).get('deletedAt')).toBeInstanceOf(Timestamp);
  });

  it('should keep an old room when someone has been in it since', async () => {
    await seedRoom(db, 'visited', OLD);
    await db
      .doc('rooms/visited/participants/maya')
      .update({ lastSeenAt: Timestamp.fromDate(RECENT) });

    await expect(lastValueFrom(deleteInactiveRooms(db, CUTOFF, vi.fn()))).resolves.toBe(0);

    expect(await exists('visited')).toBe(true);
  });

  it('should delete an old room that has no people left', async () => {
    await db.doc('rooms/empty').set({ roundStartedAt: Timestamp.fromDate(OLD) });

    await lastValueFrom(deleteInactiveRooms(db, CUTOFF, vi.fn()));

    expect(await exists('empty')).toBe(false);
  });

  it('should report a room that fails and carry on with the others', async () => {
    await seedRoom(db, 'old-1', OLD);
    await seedRoom(db, 'old-2', OLD);
    const remove = vi
      .spyOn(Object.getPrototypeOf(db.batch()) as { commit: () => Promise<unknown> }, 'commit')
      .mockRejectedValueOnce(new Error('contention'));
    const report = vi.fn();

    await expect(lastValueFrom(deleteInactiveRooms(db, CUTOFF, report))).resolves.toBe(1);

    expect(report).toHaveBeenCalledTimes(1);
    remove.mockRestore();
  });
});
