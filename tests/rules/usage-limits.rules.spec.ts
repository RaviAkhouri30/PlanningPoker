import { readFileSync } from 'node:fs';
import { type RulesTestEnvironment, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  type Firestore,
  Timestamp,
  deleteDoc,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import { PAUSED_RULES } from '../../functions/src/lib/paused-rules';
import {
  CODE,
  DENIED,
  ROOM,
  addStory,
  counted,
  createRoom,
  deleteStory,
  quota,
  room,
  seat,
  story,
  takeSeat,
} from './rules-fixtures';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Usage limits (ADR-0015): rooms per guest, people and stories per room, presence, the pause. */
describe('firestore.rules · usage limits', () => {
  let env: RulesTestEnvironment;
  let mod: Firestore;
  let maya: Firestore;

  beforeAll(async () => {
    env = await initializeTestEnvironment({
      projectId: 'demo-planning-poker',
      firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    });
  });

  beforeEach(async () => {
    await env.clearFirestore();
    mod = env.authenticatedContext('mod').firestore() as unknown as Firestore;
    maya = env.authenticatedContext('maya').firestore() as unknown as Firestore;
  });

  afterAll(async () => {
    await env.cleanup();
  });

  /** Changes stored documents with the rules off: a test setup, as if time had passed. */
  async function setUp(path: string, fields: Record<string, unknown>): Promise<void> {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore() as unknown as Firestore;
      await setDoc(doc(db, path), fields, { merge: true });
    });
  }

  function ago(ms: number): Timestamp {
    return Timestamp.fromMillis(Date.now() - ms);
  }

  /** A second room by `db`'s guest, counted on (`bump`) or as a new day's first. */
  function anotherRoom(db: Firestore, bump: boolean): Promise<void> {
    const id = 'second-room-bbbbbbbbbbbb';
    const code = 'BBBB-BBBB';
    const batch = writeBatch(db);
    batch.set(doc(db, STORE_PATHS.room(id)), { ...room(), code });
    batch.set(doc(db, STORE_PATHS.roomCode(code)), { roomId: id });
    batch.set(doc(db, `rooms/${id}/participants/mod`), seat());
    batch.set(doc(db, `rooms/${id}/counters/people`), counted('mod'), { merge: true });
    const guest = doc(db, STORE_PATHS.guest('mod'));
    if (bump) {
      batch.update(guest, {
        rooms: increment(1),
        lastRoomAt: serverTimestamp(),
        lastRoomId: id,
      });
    } else {
      batch.set(guest, quota(id));
    }
    return batch.commit();
  }

  describe('rooms per guest', () => {
    it('should refuse a room that is not counted', async () => {
      const batch = writeBatch(mod);
      batch.set(doc(mod, STORE_PATHS.room(ROOM)), room());
      batch.set(doc(mod, STORE_PATHS.roomCode(CODE)), { roomId: ROOM });
      batch.set(doc(mod, STORE_PATHS.participant(ROOM, 'mod')), seat());
      batch.set(doc(mod, STORE_PATHS.counter(ROOM, 'people')), counted('mod'), { merge: true });

      await expect(batch.commit()).rejects.toMatchObject(DENIED);
    });

    it('should refuse a second room within 30 seconds, and allow it after', async () => {
      await createRoom(mod);
      await expect(anotherRoom(mod, true)).rejects.toMatchObject(DENIED);

      await setUp(STORE_PATHS.guest('mod'), { lastRoomAt: ago(MINUTE) });

      await expect(anotherRoom(mod, true)).resolves.not.toEqual(DENIED);
    });

    it('should refuse a 21st room in a day, and start a new day once it is over', async () => {
      await createRoom(mod);
      await setUp(STORE_PATHS.guest('mod'), { rooms: 20, lastRoomAt: ago(MINUTE) });
      await expect(anotherRoom(mod, true)).rejects.toMatchObject(DENIED);
      // A new day may start only once the last one is a day old.
      await expect(anotherRoom(mod, false)).rejects.toMatchObject(DENIED);

      await setUp(STORE_PATHS.guest('mod'), { windowStartedAt: ago(DAY + MINUTE) });

      await expect(anotherRoom(mod, false)).resolves.not.toEqual(DENIED);
    });

    it('should refuse changing the count other than with a room', async () => {
      await createRoom(mod);
      await setUp(STORE_PATHS.guest('mod'), { lastRoomAt: ago(MINUTE) });
      const guest = doc(mod, STORE_PATHS.guest('mod'));

      await expect(updateDoc(guest, { rooms: 0 })).rejects.toMatchObject(DENIED);
      await expect(deleteDoc(guest)).rejects.toMatchObject(DENIED);
    });

    it('should let a guest read only their own count', async () => {
      await createRoom(mod);

      await expect(getDoc(doc(mod, STORE_PATHS.guest('mod')))).resolves.not.toEqual(DENIED);
      await expect(getDoc(doc(maya, STORE_PATHS.guest('mod')))).rejects.toMatchObject(DENIED);
    });
  });

  describe('people per room', () => {
    beforeEach(async () => {
      await createRoom(mod);
    });

    it('should refuse a seat that is not counted, or counted twice', async () => {
      await expect(
        setDoc(doc(maya, STORE_PATHS.participant(ROOM, 'maya')), seat()),
      ).rejects.toMatchObject(DENIED);
      const batch = writeBatch(maya);
      batch.set(doc(maya, STORE_PATHS.participant(ROOM, 'maya')), seat());
      batch.set(doc(maya, STORE_PATHS.counter(ROOM, 'people')), counted('maya', 2), {
        merge: true,
      });
      await expect(batch.commit()).rejects.toMatchObject(DENIED);
    });

    it('should refuse the 51st person', async () => {
      await setUp(STORE_PATHS.counter(ROOM, 'people'), { count: 50 });

      await expect(takeSeat(maya, 'maya')).rejects.toMatchObject(DENIED);
    });

    it('should seat people in a room from before the counters', async () => {
      await env.withSecurityRulesDisabled(async (context) => {
        const db = context.firestore() as unknown as Firestore;
        await deleteDoc(doc(db, STORE_PATHS.counter(ROOM, 'people')));
      });

      await expect(takeSeat(maya, 'maya')).resolves.not.toEqual(DENIED);
    });

    it('should refuse counting out someone who is still seated', async () => {
      await takeSeat(maya, 'maya');

      await expect(
        setDoc(doc(maya, STORE_PATHS.counter(ROOM, 'people')), counted('maya', -1), {
          merge: true,
        }),
      ).rejects.toMatchObject(DENIED);
    });
  });

  describe('stories per room', () => {
    beforeEach(async () => {
      await createRoom(mod);
      await takeSeat(maya, 'maya');
    });

    it('should refuse a story that is not counted', async () => {
      await expect(setDoc(doc(mod, STORE_PATHS.story(ROOM, 's1')), story())).rejects.toMatchObject(
        DENIED,
      );
    });

    it('should refuse the 201st story', async () => {
      await setUp(STORE_PATHS.counter(ROOM, 'stories'), { count: 200 });

      await expect(addStory(mod)).rejects.toMatchObject(DENIED);
    });

    it('should count a deleted story out, and refuse a delete that is not counted', async () => {
      await addStory(mod);
      await expect(deleteDoc(doc(mod, STORE_PATHS.story(ROOM, 's1')))).rejects.toMatchObject(
        DENIED,
      );

      await expect(deleteStory(mod)).resolves.not.toEqual(DENIED);
    });

    it('should let only the moderator count stories', async () => {
      await expect(
        setDoc(doc(maya, STORE_PATHS.counter(ROOM, 'stories')), counted('s1'), { merge: true }),
      ).rejects.toMatchObject(DENIED);
    });
  });

  describe('presence', () => {
    it('should take a presence stamp at most every 20 seconds', async () => {
      await createRoom(mod);
      await takeSeat(maya, 'maya');
      const mine = doc(maya, STORE_PATHS.participant(ROOM, 'maya'));
      await expect(updateDoc(mine, { lastSeenAt: serverTimestamp() })).rejects.toMatchObject(
        DENIED,
      );

      await setUp(STORE_PATHS.participant(ROOM, 'maya'), { lastSeenAt: ago(MINUTE) });

      await expect(updateDoc(mine, { lastSeenAt: serverTimestamp() })).resolves.not.toEqual(DENIED);
    });

    it('should take a "gone" stamp at most every 5 seconds, and its clearing at any time', async () => {
      await createRoom(mod);
      await takeSeat(maya, 'maya');
      const mine = doc(maya, STORE_PATHS.participant(ROOM, 'maya'));

      await expect(updateDoc(mine, { leftAt: serverTimestamp() })).resolves.not.toEqual(DENIED);
      await expect(updateDoc(mine, { leftAt: null })).resolves.not.toEqual(DENIED);
      await expect(updateDoc(mine, { leftAt: serverTimestamp() })).rejects.toMatchObject(DENIED);
      await expect(updateDoc(mine, { leftAt: ago(MINUTE) })).rejects.toMatchObject(DENIED);
      await expect(
        updateDoc(doc(mod, STORE_PATHS.participant(ROOM, 'maya')), { leftAt: serverTimestamp() }),
      ).rejects.toMatchObject(DENIED);
    });
  });
});

/** The rules `watchUsage` releases while the app is paused for the day. */
describe('paused rules', () => {
  let env: RulesTestEnvironment;

  beforeAll(async () => {
    env = await initializeTestEnvironment({
      projectId: 'demo-planning-poker-paused',
      firestore: { rules: PAUSED_RULES },
    });
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('should refuse every read and write', async () => {
    const mod = env.authenticatedContext('mod').firestore() as unknown as Firestore;

    await expect(getDoc(doc(mod, STORE_PATHS.room(ROOM)))).rejects.toMatchObject(DENIED);
    await expect(createRoom(mod)).rejects.toMatchObject(DENIED);
  });
});
