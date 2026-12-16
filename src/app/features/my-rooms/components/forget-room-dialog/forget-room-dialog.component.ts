import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HoldButtonComponent } from '@shared/components/hold-button/hold-button.component';
import { ModalDirective } from '@shared/directives/modal.directive';
import { type IRoomCard } from '../../models/i-room-card';

/**
 * Asks before a room is forgotten, and says what that does: its moderator deletes it for everyone,
 * anyone else gives up their seat and votes. Neither can be undone (ADR-0014), so the button that
 * does it must be held down, not clicked.
 */
@Component({
  selector: 'app-forget-room-dialog',
  imports: [HoldButtonComponent, ModalDirective],
  templateUrl: './forget-room-dialog.component.html',
  styleUrl: './forget-room-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgetRoomDialogComponent {
  /** The room about to be forgotten; the dialog shows while there is one. */
  public readonly room = input<IRoomCard | null>(null);

  /** Forget it after all: the button was held to the end. */
  public readonly confirmForget = output();
  /** Keep it (Cancel, Escape or the backdrop's close). */
  public readonly closed = output();
}
