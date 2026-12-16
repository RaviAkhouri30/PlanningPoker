/** Where this person stands in the round: no round open, a vote to cast, or voted. */
export enum Ballot {
  None = 'none',
  Waiting = 'waiting',
  Cast = 'cast',
}
