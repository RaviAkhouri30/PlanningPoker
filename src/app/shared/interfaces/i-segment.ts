/** One choice in a segmented switch: "Stories 3", "To do 2". */
export interface ISegment {
  /** What `segmentPick` emits. */
  readonly id: string;
  readonly label: string;
  /** A count shown after the label, if any. */
  readonly count?: number;
}
