import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AvatarComponent } from '@shared/components/avatar/avatar.component';
import { type Participant } from '@shared/models/participant.model';

/**
 * The moderator's note in the control panel while they facilitate (the default, an owner rule):
 * "You're facilitating. Players vote; you run the round.", with "Vote too".
 */
@Component({
  selector: 'app-facilitator-note',
  imports: [AvatarComponent],
  templateUrl: './facilitator-note.component.html',
  styleUrl: './facilitator-note.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FacilitatorNoteComponent {
  /** The moderator's seat, for the avatar. */
  public readonly me = input<Participant | null>(null);

  /** Asked to vote as well. */
  public readonly voteToo = output();
}
