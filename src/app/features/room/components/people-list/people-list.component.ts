import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AvatarComponent } from '@shared/components/avatar/avatar.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { CardTone } from '../../models/card-tone.enum';
import { type ISeatView, SeatSlot } from '../../models/i-seat-view';

/**
 * Everyone in the room, players first: role, presence, and whether they've voted, or their card
 * once the cards flip (the lowest and highest of differing votes in amber).
 */
@Component({
  selector: 'app-people-list',
  imports: [AvatarComponent, IconComponent],
  templateUrl: './people-list.component.html',
  styleUrl: './people-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeopleListComponent {
  /** Everyone, players first. */
  public readonly seats = input.required<readonly ISeatView[]>();
  /** The moderator's uid, for their tag. */
  public readonly moderatorUid = input('');

  protected readonly card = SeatSlot.Card;
  protected readonly tones = CardTone;
  protected readonly checkIcon = IconName.Check;
}
