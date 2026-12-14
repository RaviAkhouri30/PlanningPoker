import { type IRoomDefaults } from '@shared/interfaces/i-room-defaults';
import { DEFAULT_DECK } from './decks.constants';
import { TIMER_LIMITS } from './timer.constants';

/**
 * A first room's settings, before this browser has any saved. The lock at time up is off: a
 * countdown is a nudge, and a late vote is better than a lost one. The next story never starts
 * on its own unless the moderator turns that on.
 */
export const FIRST_ROOM_DEFAULTS: IRoomDefaults = {
  deck: DEFAULT_DECK,
  autoReveal: true,
  autoStartNext: false,
  spectatorsByDefault: false,
  timerSeconds: TIMER_LIMITS.defaultSeconds,
  lockOnTimeUp: false,
};
