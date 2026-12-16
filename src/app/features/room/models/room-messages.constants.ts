/** Text the room page shows. */
export const ROOM_MESSAGES = {
  actionFailed: 'That didn’t go through. Check your connection and try again.',
  /** The rules refused: a limit, the daily pause, or the page is out of date. */
  actionRefused:
    'That wasn’t accepted. Reload the page and try again; if it keeps happening, PlanningPoker ' +
    'may have reached today’s usage limit.',
  linkCopied: 'Link copied. Paste it in your team chat.',
  copyFailed: 'Could not copy. Select the link and copy it by hand.',
  noPlayers: 'No players yet',
  waitPlayers: 'Waiting for the players to join',
  everyone: 'Everyone has voted',
  autoOn: 'Cards flip by themselves when everyone has voted',
  autoOff: 'Auto-reveal is off. Flip when you are ready.',
  pickCard: 'Pick your card',
  changeUntilFlip: 'You can change it until the cards flip.',
  changedMind: 'Changed your mind?',
  /** The mat's pages, as the pager names them. */
  matRound: 'Round',
  matResults: 'Results',
  matCards: 'Your cards',
  changeUntilSettledPrefix: 'Pick another card until ',
  changeUntilSettledSuffix: ' settles the estimate.',
  /** "Leo changed 3 → 5": a card changed after the flip, for the moderator. */
  changedVoteInfix: ' changed ',
  changedVoteArrow: ' → ',
  timeUpTitle: 'Time’s up',
  waitingToStart: 'Waiting for the moderator to start voting',
  pressStart: 'Press Start voting when the team is ready',
  votingStopped: 'Voting stopped. The story is back to estimate.',
  storyDeletedPrefix: 'Story deleted: ',
  addFirstStory: 'Add a story',
  addAnotherStory: 'Add another story',
  spectating: 'You’re watching. The players vote and the cards flip together.',
  thinking: 'Thinking…',
  ready: 'Ready',
  voted: 'Voted',
  noVote: 'No vote',
  watching: 'Watching',
  moderator: 'Moderator',
  player: 'Player',
  spectator: 'Spectator',
  facilitator: 'Facilitator',
  joinedSuffix: ' joined the room',
  nameSeparator: ', ',
  tableReady: 'Your table is ready',
  tableReadyText: 'Share the link. A seat fills for each teammate who joins.',
  readyToVote: 'Ready to vote',
  allEstimated: 'Every story has an estimate',
  settledSuffix: 'settled. Add another story, or wrap up.',
  noStory: 'No story yet',
  firstStoryModerator: 'Add the first story and the team can start voting.',
  firstStoryPlayer: 'The moderator is adding the first story.',
  noStoriesModerator: 'No stories yet. Add them, then press Start voting.',
  noStoriesPlayer: 'No stories yet. The moderator adds them.',
  noStoriesInTab: 'Nothing here yet.',
  allStoriesDone: 'All stories estimated.',
  storyAddedPrefix: 'Story added: ',
  timeWarningSuffix: ' seconds left to vote',
  timeUpLocked: 'Time’s up. Voting is closed until the moderator resets the timer.',
  timeUpOpen: 'Time’s up. Votes still count until the cards flip.',
  votingClosed: 'Voting is closed until the moderator resets the timer.',
} as const;

/** Stagger between seats when the cards flip, in ms. */
export const FLIP_STAGGER_MS = 40;

/**
 * How long a first vote's card wobbles on the mat before the mat moves on to the round, in ms. It
 * lands just after the 0.7 s pick animation, and just after an auto-reveal's 700 ms wait.
 */
export const CARD_LANDING_MS = 750;

/** How long the mat celebrates a settled estimate before the room carries on, in ms. */
export const CELEBRATION_MS = 1900;

/** The moderator's round tools, as their buttons and tooltips say them. */
export const ROUND_TOOL_LABELS = {
  resetTimer: 'Reset timer',
  clearVotes: 'Clear votes',
  skip: 'Skip story',
  stopVoting: 'Stop voting',
} as const;
