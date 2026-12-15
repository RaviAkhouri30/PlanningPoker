import { readFileSync } from 'node:fs';
import { type RulesTestEnvironment, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { type Firestore, deleteDoc, doc, getDoc, updateDoc } from 'firebase/firestore';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import { CODE, DENIED, ROOM, addStory, createRoom, leaveSeat, takeSeat } from './rules-fixtures';

/** Who may delete a room and leave one (ADR-0014). The functions erase what is underneath. */
describe('firestore.rules · deletion', () => {
  let env: RulesTestEnvironment;
  let mod: Firestore;
  let maya: Firestore;
  let stranger: Firestore;
  let visitor: Firestore;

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
    visitor = env.unauthenticatedContext().firestore() as unknown as Firestore;
    await createRoom(mod);
    await takeSeat(maya, 'maya');
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('should let the moderator delete the room', async () => {
    await expect(deleteDoc(doc(mod, STORE_PATHS.room(ROOM)))).resolves.not.toEqual(DENIED);

    expect((await getDoc(doc(maya, STORE_PATHS.room(ROOM)))).exists()).toBe(false);
  });

  it('should refuse a player, a stranger and a visitor deleting the room', async () => {
    for (const person of [maya, stranger, visitor]) {
      await expect(deleteDoc(doc(person, STORE_PATHS.room(ROOM)))).rejects.toMatchObject(DENIED);
    }
  });

  it('should refuse deleting the code, which only the function does', async () => {
    await expect(deleteDoc(doc(mod, STORE_PATHS.roomCode(CODE)))).rejects.toMatchObject(DENIED);
  });

  it('should let a player give up their own seat, and not someone else’s', async () => {
    await expect(deleteDoc(doc(maya, STORE_PATHS.participant(ROOM, 'mod')))).rejects.toMatchObject(
      DENIED,
    );

    // Leaving counts the seat out of the room in the same commit (ADR-0015).
    await expect(deleteDoc(doc(maya, STORE_PATHS.participant(ROOM, 'maya')))).rejects.toMatchObject(
      DENIED,
    );
    await expect(leaveSeat(maya, 'maya')).resolves.not.toEqual(DENIED);
  });

  it('should refuse changing, rejoining or adding to a deleted room', async () => {
    await deleteDoc(doc(mod, STORE_PATHS.room(ROOM)));

    await expect(
      updateDoc(doc(mod, STORE_PATHS.room(ROOM)), { autoReveal: false }),
    ).rejects.toMatchObject(DENIED);
    await expect(takeSeat(stranger, 'stranger')).rejects.toMatchObject(DENIED);
    await expect(addStory(mod, 's9')).rejects.toMatchObject(DENIED);
  });
});
