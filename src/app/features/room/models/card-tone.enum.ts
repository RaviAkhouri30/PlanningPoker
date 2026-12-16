/** How a face-up card is marked after the flip, so colour is never the only signal. */
export enum CardTone {
  Plain = 'plain',
  /** The median's card: accent border. */
  Median = 'median',
  /** The lowest of differing votes: amber, "Lowest". */
  Low = 'low',
  /** The highest of differing votes: amber, "Highest". */
  High = 'high',
}
