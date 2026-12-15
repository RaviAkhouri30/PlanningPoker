import { readFileSync } from 'node:fs';
import { type RulesTestEnvironment, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  type Firestore,
  deleteDoc,
  doc,
  getDoc,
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
  counted,
  createRoom,
  deleteRoom,
  leaveSeat,
  room,
  takeSeat,
} from './rules-fixtures';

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

  /** The room `uid` would create as its moderator. */
  function ownRoom(uid: string): Record<string, unknown> {
    return { ...room(), moderatorUid: uid };
  }

  /** Does what the functions do, which the rules don't apply to. */
  function asAdmin(work: (admin: Firestore) => Promise<void>): Promise<void> {
    return env.withSecurityRulesDisabled((context) =>
      work(context.firestore() as unknown as Firestore),
    );
  }

  it('should let the moderator delete the room, marking it deleted in the same batch', async () => {
    await expect(deleteRoom(mod)).resolves.not.toEqual(DENIED);

    expect((await getDoc(doc(maya, STORE_PATHS.room(ROOM)))).exists()).toBe(false);
  });

  it('should refuse deleting the room without its deleted mark', async () => {
    await expect(deleteDoc(doc(mod, STORE_PATHS.room(ROOM)))).rejects.toMatchObject(DENIED);
  });

  it('should refuse a player, a stranger and a visitor deleting the room', async () => {
    for (const person of [maya, stranger, visitor]) {
      await expect(deleteRoom(person)).rejects.toMatchObject(DENIED);
    }
  });

  it('should refuse the deleted mark on its own, from anyone but the moderator, and reading it', async () => {
    const mark = { deletedAt: serverTimestamp() };

    await expect(setDoc(doc(mod, STORE_PATHS.deletedRoom(ROOM)), mark)).rejects.toMatchObject(
      DENIED,
    );
    const batch = writeBatch(maya);
    batch.delete(doc(maya, STORE_PATHS.participant(ROOM, 'maya')));
    batch.set(doc(maya, STORE_PATHS.deletedRoom(ROOM)), mark);
    await expect(batch.commit()).rejects.toMatchObject(DENIED);
    await deleteRoom(mod);
    await expect(getDoc(doc(mod, STORE_PATHS.deletedRoom(ROOM)))).rejects.toMatchObject(DENIED);
  });

  it('should refuse recreating a deleted room until the functions have erased it', async () => {
    await deleteRoom(mod);
    // The erase deletes the code first, then everything under the room, then the mark.
    await asAdmin((admin) => deleteDoc(doc(admin, STORE_PATHS.roomCode(CODE))));

    // Maya still has her old seat. Neither she nor a stranger may take the room over.
    await expect(createRoom(maya, 'maya', ownRoom('maya'))).rejects.toMatchObject(DENIED);
    await expect(createRoom(stranger, 'stranger', ownRoom('stranger'))).rejects.toMatchObject(
      DENIED,
    );

    await asAdmin((admin) => deleteDoc(doc(admin, STORE_PATHS.deletedRoom(ROOM))));
    await expect(createRoom(stranger, 'stranger', ownRoom('stranger'))).resolves.not.toEqual(
      DENIED,
    );
  });

  it('should refuse creating a room over a seat left in it', async () => {
    await asAdmin(async (admin) => {
      await deleteDoc(doc(admin, STORE_PATHS.room(ROOM)));
      await deleteDoc(doc(admin, STORE_PATHS.roomCode(CODE)));
    });

    await expect(createRoom(maya, 'maya', ownRoom('maya'))).rejects.toMatchObject(DENIED);
  });

  it('should let a leaver give up their seat in a deleted room without a counter', async () => {
    await deleteRoom(mod);

    await expect(deleteDoc(doc(maya, STORE_PATHS.participant(ROOM, 'maya')))).resolves.not.toEqual(
      DENIED,
    );
  });

  it('should refuse a counter write in a deleted room, which would outlive the erase', async () => {
    await deleteRoom(mod);

    await expect(leaveSeat(maya, 'maya')).rejects.toMatchObject(DENIED);
    await expect(
      setDoc(doc(maya, STORE_PATHS.counter(ROOM, 'people')), counted('maya', -1), { merge: true }),
    ).rejects.toMatchObject(DENIED);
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
    await deleteRoom(mod);

    await expect(
      updateDoc(doc(mod, STORE_PATHS.room(ROOM)), { autoReveal: false }),
    ).rejects.toMatchObject(DENIED);
    await expect(takeSeat(stranger, 'stranger')).rejects.toMatchObject(DENIED);
    await expect(addStory(mod, 's9')).rejects.toMatchObject(DENIED);
  });
});
