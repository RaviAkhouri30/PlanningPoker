import { type ISeatView } from './i-seat-view';

/** At most this many seats in each row of the table. */
export const SEATS_PER_ROW = 5;
/** A row above the mat and a row below it. */
const ROWS = 2;

/** The table's two rows of seats, and how many people didn't fit. */
export interface ISeatRows {
  readonly top: readonly ISeatView[];
  readonly bottom: readonly ISeatView[];
  /** People beyond the seats, shown as one "+N" seat; 0 when everyone fits. */
  readonly overflow: number;
}

/**
 * Splits the table's seats into a top and a bottom row, `perRow` at most each. You and the host
 * always get a seat, in the bottom row, the host in its middle; the others fill the seats in the
 * order they joined. With more people than seats, the last seat is "+N".
 */
export function seatRows(seats: readonly ISeatView[], perRow = SEATS_PER_ROW): ISeatRows {
  const capacity = perRow * ROWS;
  const overflow = seats.length > capacity ? seats.length - capacity + 1 : 0;
  const shown = seats.length - overflow;
  const pinned = seats.filter((seat) => seat.isMe || seat.isHost);
  const others = seats.filter((seat) => !seat.isMe && !seat.isHost).slice(0, shown - pinned.length);
  const bottomCount = Math.ceil(shown / ROWS);
  const bottomOthers = others.slice(0, Math.max(0, bottomCount - pinned.length));
  return {
    top: others.slice(bottomOthers.length),
    bottom: hostInMiddle([...pinned, ...bottomOthers]),
    overflow,
  };
}

/** @returns The row with the host moved to its middle. */
function hostInMiddle(row: readonly ISeatView[]): readonly ISeatView[] {
  const host = row.find((seat) => seat.isHost);
  if (host === undefined) {
    return row;
  }
  const rest = row.filter((seat) => seat !== host);
  const middle = Math.floor(row.length / ROWS);
  return [...rest.slice(0, middle), host, ...rest.slice(middle)];
}
