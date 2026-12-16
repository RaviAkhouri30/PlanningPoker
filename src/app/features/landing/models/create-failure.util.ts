import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { RoomLimit, RoomLimitError } from '@shared/utils/room-quota.util';
import { isRefused } from '@shared/utils/store-error.util';
import { LANDING_MESSAGES } from './landing-messages.constants';

/** @returns What to tell someone whose room wasn't created, from why it wasn't. */
export function createFailure(error: unknown): string {
  if (error instanceof RoomLimitError) {
    return error.limit === RoomLimit.TooSoon
      ? USAGE_MESSAGES.roomTooSoon
      : USAGE_MESSAGES.roomsToday;
  }
  // Refused after passing the limits checked here. The store gives one answer for every refusal,
  // so the message names the likely causes: App Check rejecting the browser (a low reCAPTCHA
  // score behind a VPN or a blocker) or the daily pause.
  return isRefused(error) ? LANDING_MESSAGES.createRefused : LANDING_MESSAGES.createFailed;
}
