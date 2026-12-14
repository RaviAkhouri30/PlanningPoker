import { type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as functions from './index.js';
import { clear, emulatorDb, paths, seedRoom } from './testing/emulator.js';

/** The handlers as deployed, run by hand with the events Firebase would send. */
describe('functions', () => {
  let db: Firestore;

  beforeAll(() => {
    db = emulatorDb();
  });

  beforeEach(async () => {
    await clear(db);
    await seedRoom(db, 'a', new Date('2020-01-01T00:00:00Z'));
  });

  it('should erase the room when its document is deleted', async () => {
    const data = await db.doc('rooms/a').get();
    await db.doc('rooms/a').delete();

    await functions.eraseDeletedRoom.run({ params: { roomId: 'a' }, data } as never);

    expect(await paths(db)).toEqual([]);
  });

  it('should erase the votes when a seat is deleted', async () => {
    await db.doc('rooms/a/participants/maya').delete();

    await functions.eraseLeaversVotes.run({
      params: { roomId: 'a', uid: 'maya' },
    } as never);

    expect((await paths(db)).filter((path) => path.endsWith('votes/maya'))).toEqual([]);
  });

  it('should delete inactive rooms when the daily clean-up runs', async () => {
    await functions.deleteInactiveData.run({} as never);

    expect((await db.doc('rooms/a').get()).exists).toBe(false);
  });
});
