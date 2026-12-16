/** What the middle of the table shows. */
export enum TablePhase {
  /** No round: waiting for a story or for Start voting. */
  Idle = 'idle',
  /** The moderator is alone: the table waits for the team. */
  Empty = 'empty',
  /** A round is open: the count, who it waits for, Reveal. */
  Voting = 'voting',
  /** The cards are flipped: piles, stats, verdict, settling. */
  Revealed = 'revealed',
}
