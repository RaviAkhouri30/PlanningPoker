import { type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import {
  type Firestore,
  Timestamp,
  doc,
  increment,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';

/** Documents and the batches the services commit, shared by the rules specs. */

/** What the emulator rejects a read or write with when the rules don't allow it. */
export const DENIED = { code: 'permission-denied' };
/** The room every spec works in. */
export const ROOM = 'sprint-42-aaaaaaaaaaaa';
/** That room's join code. */
export const CODE = 'X7K2-92QP';
/** The round the specs vote in: the first story opens round 2. */
export const ROUND = 2;

/** A room document as `RoomsService.create` writes it. */
export function room(): Record<string, unknown> {
  return {
    name: 'Sprint 42',
    code: CODE,
    moderatorUid: 'mod',
    moderatorName: 'Alex Kim',
    deck: 'mfib',
    autoReveal: true,
    autoStartNext: false,
    spectatorsByDefault: false,
    activeStoryId: null,
    round: 1,
    revealed: false,
    roundStartedAt: serverTimestamp(),
    timerSeconds: 60,
    lockOnTimeUp: true,
    createdAt: serverTimestamp(),
  };
}

/** A seat document as `ParticipantsService.join` writes it. */
export function seat(role = 'player'): Record<string, unknown> {
  return {
    displayName: 'Alex Kim',
    colour: 0,
    role,
    avatar: 'fox',
    votedRound: null,
    joinedAt: serverTimestamp(),
    lastSeenAt: serverTimestamp(),
  };
}

/**
 * Lets a seat change again at once, as if a second had passed since its last change: the rules
 * allow one a second (ADR-0017), and specs that change a seat twice shouldn't sleep.
 */
export function allowNextChange(env: RulesTestEnvironment, uid: string): Promise<void> {
  return env.withSecurityRulesDisabled((context) =>
    updateDoc(
      doc(context.firestore() as unknown as Firestore, STORE_PATHS.participant(ROOM, uid)),
      {
        changedAt: Timestamp.fromMillis(0),
      },
    ),
  );
}

/** A story document as `StoriesService.add` writes it. */
export function story(): Record<string, unknown> {
  return {
    key: 'PAY-214',
    title: 'Save cards',
    description: '',
    order: 1,
    status: 'pending',
    estimate: null,
    rounds: 0,
    createdAt: serverTimestamp(),
  };
}

/** The counter write that goes with adding (`by` 1) or removing (-1) one person or story. */
export function counted(id: string, by = 1): Record<string, unknown> {
  return { count: increment(by), last: id, at: serverTimestamp() };
}

/** A guest's first room-limit document, as `RoomsService.create` writes it (ADR-0015). */
export function quota(roomId = ROOM): Record<string, unknown> {
  return {
    rooms: 1,
    windowStartedAt: serverTimestamp(),
    lastRoomAt: serverTimestamp(),
    lastRoomId: roomId,
  };
}

/** The batch `RoomsService.create` commits. */
export function createRoom(db: Firestore, uid = 'mod', data = room()): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, STORE_PATHS.room(ROOM)), data);
  batch.set(doc(db, STORE_PATHS.roomCode(CODE)), { roomId: ROOM });
  batch.set(doc(db, STORE_PATHS.participant(ROOM, uid)), seat());
  batch.set(doc(db, STORE_PATHS.counter(ROOM, 'people')), counted(uid), { merge: true });
  batch.set(doc(db, STORE_PATHS.guest(uid)), quota());
  return batch.commit();
}

/** The batch `RoomsService.delete` commits: the room, and its deleted mark (ADR-0016). */
export function deleteRoom(db: Firestore): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, STORE_PATHS.room(ROOM)));
  batch.set(doc(db, STORE_PATHS.deletedRoom(ROOM)), { deletedAt: serverTimestamp() });
  return batch.commit();
}

/** The batch `ParticipantsService.join` commits for a new seat. */
export function takeSeat(db: Firestore, uid: string, data = seat()): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, STORE_PATHS.participant(ROOM, uid)), data);
  batch.set(doc(db, STORE_PATHS.counter(ROOM, 'people')), counted(uid), { merge: true });
  return batch.commit();
}

/** The batch `ParticipantsService.leave` commits for a seat that exists. */
export function leaveSeat(db: Firestore, uid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, STORE_PATHS.participant(ROOM, uid)));
  batch.set(doc(db, STORE_PATHS.counter(ROOM, 'people')), counted(uid, -1), { merge: true });
  return batch.commit();
}

/** The batch `VotesService.cast` commits. */
export function cast(db: Firestore, uid: string, card: string, round = ROUND): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, STORE_PATHS.vote(ROOM, round, uid)), {
    value: card,
    castAt: serverTimestamp(),
    uid,
    roomId: ROOM,
  });
  batch.update(doc(db, STORE_PATHS.participant(ROOM, uid)), {
    votedRound: round,
    changedAt: serverTimestamp(),
  });
  return batch.commit();
}

/** The batch `StoriesService.add` commits: a story to estimate, with no round started. */
export function addStory(db: Firestore, id = 's1'): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, STORE_PATHS.story(ROOM, id)), story());
  batch.set(doc(db, STORE_PATHS.counter(ROOM, 'stories')), counted(id), { merge: true });
  return batch.commit();
}

/** The batch `ModerationService.remove` commits for a story off the table. */
export function deleteStory(db: Firestore, id = 's1'): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, STORE_PATHS.story(ROOM, id)));
  batch.set(doc(db, STORE_PATHS.counter(ROOM, 'stories')), counted(id, -1), { merge: true });
  return batch.commit();
}

/**
 * The batch `ModerationService.select` commits ("Start voting", or a story's Vote button), and
 * `settle` with auto-start on: the story to estimate, on the table in a new round.
 */
export function startVoting(db: Firestore, round = ROUND, id = 's1'): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, STORE_PATHS.story(ROOM, id)), { status: 'pending' });
  batch.update(doc(db, STORE_PATHS.room(ROOM)), {
    activeStoryId: id,
    round,
    revealed: false,
    roundStartedAt: serverTimestamp(),
  });
  return batch.commit();
}

/** The batch `ModerationService.stop` commits ("Stop voting"): the round dropped, the story back. */
export function stopVoting(db: Firestore, round = ROUND + 1, id = 's1'): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, STORE_PATHS.story(ROOM, id)), { status: 'pending' });
  batch.update(doc(db, STORE_PATHS.room(ROOM)), {
    activeStoryId: null,
    round,
    revealed: false,
    roundStartedAt: serverTimestamp(),
  });
  return batch.commit();
}

/** The batch `ModerationService.reveal` commits. */
export function reveal(db: Firestore, round = ROUND): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, STORE_PATHS.round(ROOM, round)), {
    storyId: 's1',
    revealed: true,
    revealedAt: serverTimestamp(),
  });
  batch.update(doc(db, STORE_PATHS.room(ROOM)), { revealed: true });
  batch.update(doc(db, STORE_PATHS.story(ROOM, 's1')), { rounds: 1 });
  return batch.commit();
}
