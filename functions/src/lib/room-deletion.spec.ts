import { type Firestore, type QueryDocumentSnapshot, Timestamp } from 'firebase-admin/firestore';
import { lastValueFrom } from 'rxjs';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clear, emulatorDb, seedRoom } from '../testing/emulator.js';
import { deleteRoomWithMarker } from './room-deletion.js';

const USED = new Date('2026-12-01T09:00:00Z');
const DONE = { defaultValue: undefined };

describe('deleteRoomWithMarker', () => {
  let db: Firestore;

  beforeAll(() => {
    db = emulatorDb();
  });

  beforeEach(async () => {
    await clear(db);
    await seedRoom(db, 'a', USED);
  });

  async function read(): Promise<QueryDocumentSnapshot> {
    const rooms = await db.collection('rooms').get();
    return rooms.docs.at(0)!;
  }

  it('should delete the room and mark it deleted in one batch', async () => {
    await lastValueFrom(deleteRoomWithMarker(db, await read()), DONE);

    expect((await db.doc('rooms/a').get()).exists).toBe(false);
    expect((await db.doc('deletedRooms/a').get()).get('deletedAt')).toBeInstanceOf(Timestamp);
  });

  it('should change nothing when the room changed since it was read', async () => {
    const room = await read();
    await db.doc('rooms/a').update({ name: 'renamed' });

    await expect(lastValueFrom(deleteRoomWithMarker(db, room), DONE)).rejects.toThrow();

    expect((await db.doc('rooms/a').get()).exists).toBe(true);
    expect((await db.doc('deletedRooms/a').get()).exists).toBe(false);
  });
});
