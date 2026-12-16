import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BaseComponent } from '@shared/base/base-component';
import { RoomSkeletonComponent } from '@shared/components/room-skeleton/room-skeleton.component';
import { PendingRoomViewModel } from './pending-room.view-model';

/**
 * The room's skeleton, laid over the page while a room opens (the guard checks the seat first),
 * so creating, opening or switching to a room never shows a blank or a stale page.
 */
@Component({
  selector: 'app-pending-room',
  imports: [RoomSkeletonComponent],
  template: `@if (model.roomId() !== null) {
    <app-room-skeleton class="overlay" [name]="model.name()" />
  }`,
  styleUrl: './pending-room.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [PendingRoomViewModel],
})
export class PendingRoomComponent extends BaseComponent<string | null> {
  protected override readonly model = inject(PendingRoomViewModel);
}
