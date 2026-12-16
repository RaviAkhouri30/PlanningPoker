import { TEST_NOW } from '@shared/testing/test-backend';
import { type ISeatView } from './i-seat-view';
import { RoomView } from './room-view.builder';
import { seatRows } from './seat-layout';
import { aPerson, aState } from '../testing/room-fixtures';

/** Seats for a room moderated by `mod` (who facilitates) with `players` players, me first. */
function seats(players: number, uid = 'p0'): readonly ISeatView[] {
  const people = [
    aPerson('mod', { role: 'spectator' }),
    ...Array.from({ length: players }, (_, index) => aPerson(`p${String(index)}`)),
  ];
  return RoomView.seats(aState({ uid, people }), TEST_NOW).filter(
    (seat) => seat.isPlayer || seat.isHost,
  );
}

const uids = (row: readonly ISeatView[]): string[] => row.map((seat) => seat.uid);

describe('seatRows', () => {
  it('should put you and the host in the bottom row, the host in its middle', () => {
    const rows = seatRows(seats(5));

    expect(uids(rows.bottom)).toEqual(['p0', 'mod', 'p1']);
    expect(uids(rows.top)).toEqual(['p2', 'p3', 'p4']);
    expect(rows.overflow).toBe(0);
  });

  it('should seat the host alone in the bottom row when nobody else is there', () => {
    const rows = seatRows(seats(0, 'mod'));

    expect(uids(rows.bottom)).toEqual(['mod']);
    expect(rows.top).toEqual([]);
  });

  it('should fill ten seats and show the rest as "+N" when more people come', () => {
    const rows = seatRows(seats(12));

    expect(rows.top.length + rows.bottom.length).toBe(9);
    expect(rows.overflow).toBe(4);
    expect(uids(rows.bottom)).toContain('p0');
    expect(uids(rows.bottom)).toContain('mod');
  });
});
