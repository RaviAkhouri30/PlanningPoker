/** How long a hold-to-confirm button must be held, in milliseconds. */
export const HOLD_TO_CONFIRM_MS = 1500;

/** What a hold-to-confirm button says while it is held, and after a press that was too short. */
export const HOLD_MESSAGES = {
  holding: 'Keep holding…',
  tooShort: 'Hold until it fills',
} as const;
