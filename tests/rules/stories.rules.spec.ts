import { readFileSync } from 'node:fs';
import { type RulesTestEnvironment, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  type Firestore,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import {
  DENIED,
  ROOM,
  addStory,
  allowNextChange,
  cast,
  createRoom,
  counted,
  reveal,
  takeSeat,
  startVoting,
  stopVoting,
} from './rules-fixtures';

/**
 * The moderator's story list and rounds: Start and Stop voting, auto-start, statuses set by hand,
 * editing and deleting. Runs on the emulator (`npm run test:rules`).
 */
describe('firestore.rules · stories and rounds', () => {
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
    await createRoom(mod);
    await takeSeat(maya, 'maya');
    // A story added, then "Start voting" on it: round 2 (StoriesService.add, then select).
    await addStory(mod);
    await startVoting(mod);
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('should refuse a vote before Start voting', async () => {
    await env.clearFirestore();
    await createRoom(mod);
    await takeSeat(maya, 'maya');
    await addStory(mod);

    await expect(cast(maya, 'maya', '5', 1)).rejects.toMatchObject(DENIED);
  });

  it('should let the moderator settle a story and start the next one when auto-start is on', async () => {
    await updateDoc(doc(mod, STORE_PATHS.room(ROOM)), { autoStartNext: true });
    await addStory(mod, 's2');
    await reveal(mod);

    const batch = writeBatch(mod);
    batch.update(doc(mod, STORE_PATHS.story(ROOM, 's1')), { status: 'done', estimate: '5' });
    batch.update(doc(mod, STORE_PATHS.room(ROOM)), {
      activeStoryId: 's2',
      round: 3,
      revealed: false,
      roundStartedAt: serverTimestamp(),
    });
    await expect(batch.commit()).resolves.not.toEqual(DENIED);
    await expect(cast(maya, 'maya', '3', 3)).resolves.not.toEqual(DENIED);
  });

  it('should let only the moderator turn auto-start on, as a yes or no', async () => {
    const ref = doc(mod, STORE_PATHS.room(ROOM));
    await expect(updateDoc(ref, { autoStartNext: true })).resolves.not.toEqual(DENIED);
    await expect(updateDoc(ref, { autoStartNext: 'yes' })).rejects.toMatchObject(DENIED);
    await expect(
      updateDoc(doc(maya, STORE_PATHS.room(ROOM)), { autoStartNext: false }),
    ).rejects.toMatchObject(DENIED);
  });

  it('should let the moderator stop voting, dropping the round and closing it to votes', async () => {
    await cast(maya, 'maya', '5');

    await expect(stopVoting(maya)).rejects.toMatchObject(DENIED);
    await expect(stopVoting(mod)).resolves.not.toEqual(DENIED);

    // The dropped round's cards stay secret: it is never revealed.
    await expect(getDocs(collection(mod, STORE_PATHS.votes(ROOM, 2)))).rejects.toMatchObject(
      DENIED,
    );
    // Only the closed round may refuse these, not the one-change-a-second limit (ADR-0017).
    await allowNextChange(env, 'maya');
    await expect(cast(maya, 'maya', '8', 3)).rejects.toMatchObject(DENIED);
    await expect(startVoting(mod, 4)).resolves.not.toEqual(DENIED);
    await expect(cast(maya, 'maya', '8', 4)).resolves.not.toEqual(DENIED);
  });

  it('should let the moderator set any status by hand, and no one else', async () => {
    const ref = (db: Firestore): ReturnType<typeof doc> => doc(db, STORE_PATHS.story(ROOM, 's1'));
    for (const status of ['needs-info', 'blocked', 'deferred', 'split', 'dropped', 'skipped']) {
      await expect(updateDoc(ref(mod), { status, estimate: null })).resolves.not.toEqual(DENIED);
    }
    await expect(updateDoc(ref(mod), { status: 'declined' })).rejects.toMatchObject(DENIED);
    await expect(updateDoc(ref(maya), { status: 'blocked' })).rejects.toMatchObject(DENIED);
  });

  it('should refuse a negative estimate, with either minus sign, and keep free-text ones', async () => {
    const ref = doc(mod, STORE_PATHS.story(ROOM, 's1'));
    for (const estimate of ['-5', '\u22125', ' -1']) {
      await expect(updateDoc(ref, { status: 'done', estimate })).rejects.toMatchObject(DENIED);
    }
    for (const estimate of ['0', '13', 'XL', '?']) {
      await expect(updateDoc(ref, { status: 'done', estimate })).resolves.not.toEqual(DENIED);
    }
  });

  it('should let the moderator edit and delete a story, ending its round, and no one else', async () => {
    const ref = (db: Firestore): ReturnType<typeof doc> => doc(db, STORE_PATHS.story(ROOM, 's1'));
    await expect(
      updateDoc(ref(mod), { key: 'PAY-9', title: 'Save cards later', description: 'Visa' }),
    ).resolves.not.toEqual(DENIED);
    await expect(updateDoc(ref(maya), { title: 'Mine now' })).rejects.toMatchObject(DENIED);
    await expect(deleteDoc(ref(maya))).rejects.toMatchObject(DENIED);

    const batch = writeBatch(mod);
    batch.update(doc(mod, STORE_PATHS.room(ROOM)), {
      activeStoryId: null,
      round: 3,
      revealed: false,
      roundStartedAt: serverTimestamp(),
    });
    batch.delete(ref(mod));
    batch.set(doc(mod, STORE_PATHS.counter(ROOM, 'stories')), counted('s1', -1), { merge: true });
    await expect(batch.commit()).resolves.not.toEqual(DENIED);
  });
});
