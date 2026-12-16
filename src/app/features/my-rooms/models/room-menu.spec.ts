import { RoomRole } from '@shared/enums/room-role.enum';
import { type IRoomCard } from './i-room-card';
import { RoomMenuAction, roomMenu, roomMenuAction } from './room-menu';

const CARD: IRoomCard = {
  id: 'sprint-42-x7k2qpm4hd9w',
  name: 'Sprint 42',
  code: 'AAAA-AAAA',
  role: RoomRole.Moderator,
  isModerator: true,
  roleLabel: 'Moderator',
  visitLabel: 'Opened just now',
  retired: false,
  open: ['/r', 'sprint-42-x7k2qpm4hd9w'],
};

function ids(card: IRoomCard): readonly string[] {
  return roomMenu(card).flatMap((entry) => ('id' in entry ? [entry.id] : []));
}

describe('roomMenu', () => {
  it('should offer a backup, then forgetting, when the room is current', () => {
    expect(ids(CARD)).toEqual([RoomMenuAction.BackUp, RoomMenuAction.Forget]);
  });

  it('should offer only forgetting when the room was retired', () => {
    expect(ids({ ...CARD, retired: true })).toEqual([RoomMenuAction.Forget]);
  });

  it('should read a pick back as its action, and an unknown id as none', () => {
    expect(roomMenuAction('forget')).toBe(RoomMenuAction.Forget);
    expect(roomMenuAction('rename')).toBeNull();
  });
});
