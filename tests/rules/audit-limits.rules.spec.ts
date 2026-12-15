import { readFileSync } from 'node:fs';
import { type RulesTestEnvironment, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  type Firestore,
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import {
  CODE,
  DENIED,
  ROOM,
  addStory,
  allowNextChange,
  cast,
  counted,
  createRoom,
  quota,
  room,
  seat,
  startVoting,
  takeSeat,
} from './rules-fixtures';

/** A room from before 1.14.2: 6 random characters in its id, 6 in its code (ADR-0017). */
const LEGACY = 'sprint-42-x7k2qp';
const LEGACY_CODE = 'X7K2-92';

/** The second security audit's limits (ADR-0017). Runs on the emulator (`npm run test:rules`). */
describe('firestore.rules · audit 2 limits', () => {
  let env: RulesTestEnvironment;
  let mod: Firestore;
  let maya: Firestore;
  let stranger: Firestore;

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
    stranger = env.authenticatedContext('stranger').firestore() as unknown as Firestore;
    await createRoom(mod);
    await takeSeat(maya, 'maya');
    await addStory(mod);
    await startVoting(mod);
  });

  afterAll(async () => {
    await env.cleanup();
  });

  describe('legacy rooms', () => {
    beforeEach(async () => {
      await env.withSecurityRulesDisabled(async (context) => {
        const db = context.firestore() as unknown as Firestore;
        await setDoc(doc(db, STORE_PATHS.room(LEGACY)), { ...room(), code: LEGACY_CODE });
        await setDoc(doc(db, STORE_PATHS.roomCode(LEGACY_CODE)), { roomId: LEGACY });
        await setDoc(doc(db, STORE_PATHS.participant(LEGACY, 'mod')), seat());
      });
    });

    it('should refuse a legacy room, its code and its people, and still serve current ones', async () => {
      await expect(getDoc(doc(stranger, STORE_PATHS.room(LEGACY)))).rejects.toMatchObject(DENIED);
      await expect(getDoc(doc(stranger, STORE_PATHS.roomCode(LEGACY_CODE)))).rejects.toMatchObject(
        DENIED,
      );
      await expect(
        getDocs(collection(stranger, STORE_PATHS.participants(LEGACY))),
      ).rejects.toMatchObject(DENIED);
      await expect(getDoc(doc(stranger, STORE_PATHS.room(ROOM)))).resolves.not.toEqual(DENIED);
      await expect(getDoc(doc(stranger, STORE_PATHS.roomCode(CODE)))).resolves.not.toEqual(DENIED);
    });

    it('should refuse a new seat in a legacy room', async () => {
      const batch = writeBatch(stranger);
      batch.set(doc(stranger, STORE_PATHS.participant(LEGACY, 'stranger')), seat());
      batch.set(doc(stranger, STORE_PATHS.counter(LEGACY, 'people')), counted('stranger'), {
        merge: true,
      });

      await expect(batch.commit()).rejects.toMatchObject(DENIED);
    });

    it('should refuse to create a room with a short id', async () => {
      const id = 'new-room-x7k2qp';
      const batch = writeBatch(stranger);
      batch.set(doc(stranger, STORE_PATHS.room(id)), {
        ...room(),
        moderatorUid: 'stranger',
        code: 'QQQQ-QQQQ',
      });
      batch.set(doc(stranger, STORE_PATHS.roomCode('QQQQ-QQQQ')), { roomId: id });
      batch.set(doc(stranger, STORE_PATHS.participant(id, 'stranger')), seat());
      batch.set(doc(stranger, STORE_PATHS.counter(id, 'people')), counted('stranger'), {
        merge: true,
      });
      batch.set(doc(stranger, STORE_PATHS.guest('stranger')), quota(id));

      await expect(batch.commit()).rejects.toMatchObject(DENIED);
    });
  });

  describe('one seat change a second', () => {
    const mine = (): ReturnType<typeof doc> => doc(maya, STORE_PATHS.participant(ROOM, 'maya'));

    it('should take a stamped change, then refuse another within the second', async () => {
      await expect(
        updateDoc(mine(), { displayName: 'Maya', changedAt: serverTimestamp() }),
      ).resolves.not.toEqual(DENIED);
      await expect(
        updateDoc(mine(), { colour: 2, changedAt: serverTimestamp() }),
      ).rejects.toMatchObject(DENIED);
      await allowNextChange(env, 'maya');
      await expect(
        updateDoc(mine(), { colour: 2, changedAt: serverTimestamp() }),
      ).resolves.not.toEqual(DENIED);
    });

    it('should refuse a change without its stamp, or with a stamp of another time', async () => {
      await expect(updateDoc(mine(), { colour: 2 })).rejects.toMatchObject(DENIED);
      await expect(
        updateDoc(mine(), { colour: 2, changedAt: Timestamp.fromMillis(5) }),
      ).rejects.toMatchObject(DENIED);
    });

    it('should refuse a write that changes nothing', async () => {
      await expect(updateDoc(mine(), {})).rejects.toMatchObject(DENIED);
      await expect(updateDoc(mine(), { colour: 0 })).rejects.toMatchObject(DENIED);
    });

    it('should leave presence to its own rule, without a stamp', async () => {
      await env.withSecurityRulesDisabled(async (context) => {
        const db = context.firestore() as unknown as Firestore;
        await updateDoc(doc(db, STORE_PATHS.participant(ROOM, 'maya')), {
          lastSeenAt: Timestamp.fromMillis(0),
        });
      });

      await expect(updateDoc(mine(), { lastSeenAt: serverTimestamp() })).resolves.not.toEqual(
        DENIED,
      );
    });

    it('should hold the moderator’s role changes to the same pace, with a stamp', async () => {
      const theirs = doc(mod, STORE_PATHS.participant(ROOM, 'maya'));
      await expect(updateDoc(theirs, { role: 'spectator' })).rejects.toMatchObject(DENIED);
      await expect(
        updateDoc(theirs, { role: 'spectator', changedAt: serverTimestamp() }),
      ).resolves.not.toEqual(DENIED);
      await expect(
        updateDoc(theirs, { role: 'player', changedAt: serverTimestamp() }),
      ).rejects.toMatchObject(DENIED);
    });
  });

  describe('votes', () => {
    it('should refuse a vote that doesn’t name its room and voter', async () => {
      const without = writeBatch(maya);
      without.set(doc(maya, STORE_PATHS.vote(ROOM, 2, 'maya')), {
        value: '5',
        castAt: serverTimestamp(),
      });
      without.update(doc(maya, STORE_PATHS.participant(ROOM, 'maya')), {
        votedRound: 2,
        changedAt: serverTimestamp(),
      });
      await expect(without.commit()).rejects.toMatchObject(DENIED);

      const wrong = writeBatch(maya);
      wrong.set(doc(maya, STORE_PATHS.vote(ROOM, 2, 'maya')), {
        value: '5',
        castAt: serverTimestamp(),
        uid: 'mod',
        roomId: 'other-room-aaaaaaaaaaaa',
      });
      wrong.update(doc(maya, STORE_PATHS.participant(ROOM, 'maya')), {
        votedRound: 2,
        changedAt: serverTimestamp(),
      });
      await expect(wrong.commit()).rejects.toMatchObject(DENIED);
    });

    it('should refuse a vote changed again within the second', async () => {
      await expect(cast(maya, 'maya', '5')).resolves.not.toEqual(DENIED);
      await expect(cast(maya, 'maya', '8')).rejects.toMatchObject(DENIED);
    });

    it('should refuse a vote, or taking it back, without the seat’s change', async () => {
      await cast(maya, 'maya', '5');
      await allowNextChange(env, 'maya');

      await expect(
        setDoc(doc(maya, STORE_PATHS.vote(ROOM, 2, 'maya')), {
          value: '8',
          castAt: serverTimestamp(),
          uid: 'maya',
          roomId: ROOM,
        }),
      ).rejects.toMatchObject(DENIED);
      await expect(deleteDoc(doc(maya, STORE_PATHS.vote(ROOM, 2, 'maya')))).rejects.toMatchObject(
        DENIED,
      );
    });
  });
});
