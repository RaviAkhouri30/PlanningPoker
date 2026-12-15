import { type Firestore, Timestamp } from 'firebase-admin/firestore';
import { lastValueFrom } from 'rxjs';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clear, emulatorDb } from '../testing/emulator.js';
import { deleteOldQuotas } from './guest-quotas.js';

describe('deleteOldQuotas', () => {
  let db: Firestore;

  beforeAll(() => {
    db = emulatorDb();
  });

  beforeEach(async () => {
    await clear(db);
  });

  it('should delete only the room limits whose last room is older than the cutoff', async () => {
    const cutoff = new Date('2026-12-13T00:00:00Z');
    await db
      .doc('guests/old')
      .set({ rooms: 3, lastRoomAt: Timestamp.fromDate(new Date('2026-12-12T00:00:00Z')) });
    await db
      .doc('guests/new')
      .set({ rooms: 1, lastRoomAt: Timestamp.fromDate(new Date('2026-12-14T00:00:00Z')) });

    await expect(lastValueFrom(deleteOldQuotas(db, cutoff))).resolves.toBe(1);

    expect((await db.doc('guests/old').get()).exists).toBe(false);
    expect((await db.doc('guests/new').get()).exists).toBe(true);
  });
});
