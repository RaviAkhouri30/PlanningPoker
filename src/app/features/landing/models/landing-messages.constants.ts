/** Text the landing page's forms show. */
export const LANDING_MESSAGES = {
  createFailed: 'Could not create the room. Check your connection and try again.',
  createRefused:
    'Could not create the room. A VPN, an ad blocker or strict privacy settings can block our ' +
    'security check, or PlanningPoker may have reached today’s usage limit. Try again, or try ' +
    'another browser.',
  retryLabel: 'Try again',
  codeInvalid: 'Enter the 8-character code, e.g. X7K2-92QP.',
  termsFirst: 'Accept the terms above first, then join.',
  termsToast: 'Tick the box to accept the Terms of use and the Privacy policy first.',
  codeUnknown: 'No room has that code. Check it and try again.',
  codeFailed: 'Could not look up that code. Try again.',
  codeRefused:
    'Could not look up that code. A VPN, an ad blocker or strict privacy settings can block our ' +
    'security check, or PlanningPoker may have reached today’s usage limit. Try again, or try ' +
    'another browser.',
  createLabel: 'Create my room',
  ctaLabel: 'Create room',
  createAsPrefix: 'Create room as ',
  slugPlaceholder: 'your-room',
} as const;
