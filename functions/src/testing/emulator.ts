import { getApps, initializeApp } from 'firebase-admin/app';
import { type Firestore, Timestamp, getFirestore } from 'firebase-admin/firestore';

/** The emulators' project; never a real one. */
const PROJECT = 'demo-planning-poker';

/** @returns Firestore on the emulator; throws outside it, so a spec can't touch real data. */
export function emulatorDb(): Firestore {
  if (process.env['FIRESTORE_EMULATOR_HOST'] === undefined) {
    throw new Error('Run through `npm run test:functions`, which starts the emulators.');
  }
  if (getApps().length === 0) {
    initializeApp({ projectId: PROJECT });
  }
  return getFirestore();
}

/** Empties the database between specs. */
export async function clear(db: Firestore): Promise<void> {
  for (const collection of await db.listCollections()) {
    await db.recursiveDelete(collection);
  }
}

/** Every document path left in the database, sorted. */
export async function paths(db: Firestore): Promise<string[]> {
  const groups = ['rooms', 'roomCodes', 'participants', 'stories', 'rounds', 'votes'];
  const found = await Promise.all(groups.map((group) => db.collectionGroup(group).get()));
  return found
    .flatMap((group) => group.docs.map((item) => item.ref.path))
    .sort((a, b) => a.localeCompare(b));
}

/** A room used at `usedAt`: two people, a story, a revealed round 1 and an unrevealed round 2. */
export async function seedRoom(db: Firestore, id: string, usedAt: Date): Promise<void> {
  const at = Timestamp.fromDate(usedAt);
  const room = db.collection('rooms').doc(id);
  const batch = db.batch();
  batch.set(room, { name: id, code: `CODE-${id}`, moderatorUid: 'mod', roundStartedAt: at });
  batch.set(db.collection('roomCodes').doc(`CODE-${id}`), { roomId: id });
  for (const uid of ['mod', 'maya']) {
    batch.set(room.collection('participants').doc(uid), { displayName: uid, lastSeenAt: at });
    batch.set(room.collection('rounds/1/votes').doc(uid), {
      value: '5',
      castAt: at,
      uid,
      roomId: id,
    });
    batch.set(room.collection('rounds/2/votes').doc(uid), {
      value: '8',
      castAt: at,
      uid,
      roomId: id,
    });
  }
  batch.set(room.collection('stories').doc('s1'), { title: 'Save cards' });
  batch.set(room.collection('rounds').doc('1'), { storyId: 's1', revealed: true });
  await batch.commit();
}
