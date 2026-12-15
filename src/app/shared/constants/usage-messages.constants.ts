/** What the app says when a limit or the daily pause refuses something (ADR-0015). */
export const USAGE_MESSAGES = {
  pausedTitle: 'Can’t open this right now',
  paused:
    'PlanningPoker may have reached today’s usage limit, which keeps it free. Your rooms are ' +
    'safe. Try again later today or tomorrow.',
  pausedShort: 'PlanningPoker may have reached today’s usage limit. Try again later.',
  roomTooSoon: 'You just created a room. Wait half a minute, then try again.',
  roomsToday: 'You’ve created 20 rooms today, the most for one day. Try again tomorrow.',
  roomFull: 'This room is full: it seats 50 people.',
  storiesFull: 'This room has 200 stories, the most it can hold.',
} as const;
