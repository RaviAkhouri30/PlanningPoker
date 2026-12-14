import { type Auth, type ListUsersResult, type UserRecord, getAuth } from 'firebase-admin/auth';
import { lastValueFrom } from 'rxjs';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { emulatorDb } from '../testing/emulator.js';
import { deleteInactiveGuests } from './inactive-guests.js';

const CUTOFF = new Date('2025-12-14T03:00:00Z');
const OLD = 'Sat, 13 Dec 2025 09:00:00 GMT';
const RECENT = 'Mon, 15 Dec 2025 09:00:00 GMT';

function user(uid: string, change: object = {}): UserRecord {
  return {
    uid,
    providerData: [],
    metadata: { creationTime: OLD, lastSignInTime: OLD, lastRefreshTime: OLD },
    ...change,
  } as unknown as UserRecord;
}

describe('deleteInactiveGuests', () => {
  it('should delete only old guests, across every page', async () => {
    const pages: ListUsersResult[] = [
      {
        users: [
          user('old'),
          user('refreshed', {
            metadata: { creationTime: OLD, lastSignInTime: OLD, lastRefreshTime: RECENT },
          }),
          user('has-email', { email: 'a@example.com' }),
          user('has-provider', { providerData: [{ providerId: 'google.com' }] }),
        ],
        pageToken: 'next',
      },
      { users: [user('new', { metadata: { creationTime: RECENT } })], pageToken: 'last' },
      { users: [user('never-refreshed', { metadata: { creationTime: OLD } })] },
    ];
    const listUsers = vi.fn(() => Promise.resolve(pages.shift()!));
    const deleteUsers = vi.fn((uids: string[]) => Promise.resolve({ successCount: uids.length }));

    const deleted = await lastValueFrom(
      deleteInactiveGuests({ listUsers, deleteUsers } as unknown as Auth, CUTOFF),
    );

    expect(deleted).toBe(2);
    expect(deleteUsers.mock.calls).toEqual([[['old']], [['never-refreshed']]]);
  });

  describe('on the emulator', () => {
    let auth: Auth;

    beforeAll(() => {
      emulatorDb();
      auth = getAuth();
    });

    beforeEach(async () => {
      const { users } = await auth.listUsers();
      await auth.deleteUsers(users.map((item) => item.uid));
    });

    it('should delete a guest but never someone with an email', async () => {
      await auth.createUser({ uid: 'guest', displayName: 'Maya' });
      await auth.createUser({ uid: 'member', email: 'member@example.com' });
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await expect(lastValueFrom(deleteInactiveGuests(auth, tomorrow))).resolves.toBe(1);

      expect((await auth.listUsers()).users.map((item) => item.uid)).toEqual(['member']);
    });
  });
});
