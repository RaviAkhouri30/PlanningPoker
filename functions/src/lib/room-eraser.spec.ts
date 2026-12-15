import { type Firestore, Timestamp } from 'firebase-admin/firestore';
import { lastValueFrom } from 'rxjs';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clear, emulatorDb, paths, seedRoom } from '../testing/emulator.js';
import { eraseRoom, eraseVotes, millisOf } from './room-eraser.js';

const USED = new Date('2026-11-25T09:00:00Z');
const DONE = { defaultValue: undefined };

describe('room eraser', () => {
  let db: Firestore;

  beforeAll(() => {
    db = emulatorDb();
  });

  beforeEach(async () => {
    await clear(db);
    await seedRoom(db, 'a', USED);
    await seedRoom(db, 'b', USED);
  });

  it('should erase everything under a deleted room, and only that room', async () => {
    await db.doc('rooms/a').delete();

    await lastValueFrom(eraseRoom(db, 'a', 'CODE-a'), DONE);

    const left = await paths(db);
    expect(left.filter((path) => path.includes('rooms/a') || path.includes('CODE-a'))).toEqual([]);
    expect(left).toContain('rooms/b/rounds/2/votes/maya');
    expect(left).toContain('roomCodes/CODE-b');
  });

  it('should lift the deleted-room marker only once the room is erased', async () => {
    await db.doc('deletedRooms/a').set({ deletedAt: Timestamp.fromDate(USED) });
    await db.doc('deletedRooms/b').set({ deletedAt: Timestamp.fromDate(USED) });

    await lastValueFrom(eraseRoom(db, 'a', 'CODE-a'), DONE);

    expect((await db.doc('deletedRooms/a').get()).exists).toBe(false);
    expect((await db.doc('deletedRooms/b').get()).exists).toBe(true);
  });

  it('should do nothing the second time when a retry runs', async () => {
    await lastValueFrom(eraseRoom(db, 'a', 'CODE-a'), DONE);

    await expect(lastValueFrom(eraseRoom(db, 'a', 'CODE-a'), DONE)).resolves.toBeUndefined();
  });

  it('should keep a code that belongs to another room', async () => {
    await lastValueFrom(eraseRoom(db, 'a', 'CODE-b'), DONE);

    expect(await paths(db)).toContain('roomCodes/CODE-b');
  });

  it('should still erase the room when it has no code', async () => {
    await lastValueFrom(eraseRoom(db, 'a', undefined), DONE);

    expect((await paths(db)).filter((path) => path.startsWith('rooms/a'))).toEqual([]);
  });

  it('should erase a leaver’s votes in revealed and unrevealed rounds, and nobody else’s', async () => {
    await db.doc('rooms/a/participants/maya').delete();

    await lastValueFrom(eraseVotes(db, 'a', 'maya'), DONE);

    const votes = (await paths(db)).filter((path) => path.includes('rooms/a/rounds/'));
    expect(votes).toEqual([
      'rooms/a/rounds/1',
      'rooms/a/rounds/1/votes/mod',
      'rooms/a/rounds/2/votes/mod',
    ]);
    expect(await paths(db)).toContain('rooms/b/rounds/1/votes/maya');
  });

  it('should look votes up by roomId and uid, not round by round', async () => {
    // A vote without the fields isn't found: only rooms from before 1.14.2 hold such votes, and
    // those rooms are retired (ADR-0017). Reading round by round would have found it.
    await db.doc('rooms/a/participants/maya').delete();
    await db
      .doc('rooms/a/rounds/7/votes/maya')
      .set({ value: '1', castAt: Timestamp.fromDate(USED) });

    await lastValueFrom(eraseVotes(db, 'a', 'maya'), DONE);

    const left = (await paths(db)).filter((path) => path.startsWith('rooms/a/rounds/'));
    expect(left).toContain('rooms/a/rounds/7/votes/maya');
    expect(left).not.toContain('rooms/a/rounds/2/votes/maya');
  });

  it('should erase only the votes from before their new seat when they have come back', async () => {
    await db
      .doc('rooms/a/participants/maya')
      .set({ joinedAt: Timestamp.fromMillis(USED.getTime() + 1) });
    await db.doc('rooms/a/rounds/2/votes/maya').set({
      value: '3',
      castAt: Timestamp.fromMillis(USED.getTime() + 2),
      uid: 'maya',
      roomId: 'a',
    });

    await lastValueFrom(eraseVotes(db, 'a', 'maya'), DONE);

    const left = await paths(db);
    expect(left).not.toContain('rooms/a/rounds/1/votes/maya');
    expect(left).toContain('rooms/a/rounds/2/votes/maya');
  });

  it('should read anything but a timestamp as 0', () => {
    expect(millisOf(undefined)).toBe(0);
    expect(millisOf('yesterday')).toBe(0);
  });
});
