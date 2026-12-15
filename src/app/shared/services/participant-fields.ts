import { SERVER_TIME, type StoreFields } from '@core/interfaces/i-realtime-store';
import { type ISeatProfile } from '@shared/interfaces/i-seat-profile';

/**
 * Goes with every change to a seat but presence: the rules allow one a second, and a vote or a
 * vote taken back changes the seat too, so it is limited the same way (ADR-0017).
 * @returns The seat's change stamp.
 */
export function seatChanged(): StoreFields {
  return { changedAt: SERVER_TIME };
}

/**
 * @param profile The seat as chosen on the join form.
 * @returns A new participant document: not voted yet, joined and seen now. No change stamp, so
 *   the first vote can follow at once.
 */
export function participantFields(profile: ISeatProfile): StoreFields {
  return {
    displayName: profile.displayName,
    colour: profile.colour,
    role: profile.role,
    avatar: profile.avatar,
    votedRound: null,
    joinedAt: SERVER_TIME,
    lastSeenAt: SERVER_TIME,
  };
}
