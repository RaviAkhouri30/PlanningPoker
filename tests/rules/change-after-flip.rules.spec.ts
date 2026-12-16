import { readFileSync } from 'node:fs';
import { type RulesTestEnvironment, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  type Firestore,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import {
  DENIED,
  ROOM,
  ROUND,
  addStory,
  allowNextChange,
  cast,
  createRoom,
  reveal,
  seat,
  startVoting,
  stopVoting,
  takeSeat,
} from './rules-fixtures';

/**
 * "Allow changing votes after the flip" (ADR-0020): a vote cast before the flip may change until
 * the estimate is settled, only with the room's setting on. Runs on the emulator started by
 * `npm run test:rules` (project `demo-planning-poker`).
 */
describe('firestore.rules · changing a vote after the flip', () => {
  let env: RulesTestEnvironment;
  let mod: Firestore;
  let maya: Firestore;
  let leo: Firestore;
  let sam: Firestore;

  /** What `ModerationService.setChangeAfterFlip` commits. */
  function allowChanges(db: Firestore, on: unknown = true): Promise<void> {
    return updateDoc(doc(db, STORE_PATHS.room(ROOM)), { changeAfterFlip: on });
  }

  /** Maya votes 5 (Leo doesn't), the moderator flips, and Maya may change her seat again. */
  async function flipWithMayaOn5(): Promise<void> {
    await cast(maya, 'maya', '5');
    await reveal(mod);
    await allowNextChange(env, 'maya');
  }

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
    leo = env.authenticatedContext('leo').firestore() as unknown as Firestore;
    sam = env.authenticatedContext('sam').firestore() as unknown as Firestore;
    await createRoom(mod);
    await takeSeat(maya, 'maya');
    await takeSeat(leo, 'leo');
    await takeSeat(sam, 'sam', seat('spectator'));
    await addStory(mod);
    await startVoting(mod);
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('should let the moderator turn the setting on and off, as a yes or no only', async () => {
    await expect(allowChanges(mod)).resolves.not.toEqual(DENIED);
    await expect(allowChanges(mod, false)).resolves.not.toEqual(DENIED);
    await expect(allowChanges(mod, 'yes')).rejects.toMatchObject(DENIED);
    await expect(allowChanges(maya)).rejects.toMatchObject(DENIED);
  });

  it('should keep the cards locked after the flip when the setting is off', async () => {
    await flipWithMayaOn5();

    await expect(cast(maya, 'maya', '8')).rejects.toMatchObject(DENIED);
  });

  it('should let a player change their vote after the flip when the setting is on', async () => {
    await allowChanges(mod);
    await flipWithMayaOn5();

    await expect(cast(maya, 'maya', '8')).resolves.not.toEqual(DENIED);
  });

  it('should keep the deck and the one-change-a-second limit after the flip', async () => {
    await allowChanges(mod);
    await flipWithMayaOn5();

    await expect(cast(maya, 'maya', 'XL')).rejects.toMatchObject(DENIED);
    await expect(cast(maya, 'maya', '8')).resolves.not.toEqual(DENIED);
    await expect(cast(maya, 'maya', '13')).rejects.toMatchObject(DENIED);
  });

  it('should refuse a first vote after the flip, even with the setting on', async () => {
    await allowChanges(mod);
    await flipWithMayaOn5();

    await expect(cast(leo, 'leo', '8')).rejects.toMatchObject(DENIED);
  });

  it('should refuse spectators and other people’s votes after the flip', async () => {
    await allowChanges(mod);
    await flipWithMayaOn5();

    await expect(cast(sam, 'sam', '8')).rejects.toMatchObject(DENIED);
    await expect(cast(leo, 'maya', '8')).rejects.toMatchObject(DENIED);
  });

  it('should refuse taking a vote back after the flip, even with the setting on', async () => {
    await allowChanges(mod);
    await flipWithMayaOn5();

    const batch = writeBatch(maya);
    batch.delete(doc(maya, STORE_PATHS.vote(ROOM, ROUND, 'maya')));
    batch.update(doc(maya, STORE_PATHS.participant(ROOM, 'maya')), {
      votedRound: null,
      changedAt: serverTimestamp(),
    });

    await expect(batch.commit()).rejects.toMatchObject(DENIED);
    await expect(deleteDoc(doc(maya, STORE_PATHS.vote(ROOM, ROUND, 'maya')))).rejects.toMatchObject(
      DENIED,
    );
  });

  it('should lock the round for good once the estimate is settled', async () => {
    await allowChanges(mod);
    await flipWithMayaOn5();
    // Accept, Vote again and Skip all start the next round.
    await startVoting(mod, ROUND + 1);

    await expect(cast(maya, 'maya', '8')).rejects.toMatchObject(DENIED);
  });

  it('should lock the round once voting stops on the story', async () => {
    await allowChanges(mod);
    await flipWithMayaOn5();
    await stopVoting(mod);

    await expect(cast(maya, 'maya', '8')).rejects.toMatchObject(DENIED);
  });
});
