import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@shared/components/icon/icon.component';
import { MenuComponent } from '@shared/components/menu/menu.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { type IRoomCard } from '../../models/i-room-card';
import { RoomMenuAction, roomMenu, roomMenuAction } from '../../models/room-menu';

/**
 * The rooms on My rooms as cards: name, last visit, code, your role and Open (the primary button
 * on the most recent), with Back up and Forget in a ⋮ menu, then a tile to start a new room.
 */
@Component({
  selector: 'app-saved-room-list',
  imports: [RouterLink, IconComponent, MenuComponent],
  templateUrl: './saved-room-list.component.html',
  styleUrl: './saved-room-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SavedRoomListComponent {
  /** The rooms, most recent first. */
  public readonly rooms = input.required<readonly IRoomCard[]>();

  /** A backup is being made, so Back up waits. */
  public readonly busy = input(false);

  /** A room is being deleted or left, so Forget waits. */
  public readonly removing = input(false);

  /** Asked to forget a room (by id): delete or leave it. The page confirms first. */
  public readonly forgetRoom = output<string>();

  /** Asked to save a room (by id) as a CSV file. */
  public readonly backupRoom = output<string>();

  protected readonly arrowIcon = IconName.ArrowRight;
  protected readonly plusIcon = IconName.Plus;
  protected readonly menuOf = roomMenu;

  /**
   * Routes a pick from a card's menu. A menu item can't be disabled, so a pick made while the
   * same kind of work is running is dropped here instead.
   */
  protected onMenu(roomId: string, id: string): void {
    const action = roomMenuAction(id);
    if (action === RoomMenuAction.BackUp && !this.busy()) {
      this.backupRoom.emit(roomId);
    } else if (action === RoomMenuAction.Forget && !this.removing()) {
      this.forgetRoom.emit(roomId);
    }
  }
}
