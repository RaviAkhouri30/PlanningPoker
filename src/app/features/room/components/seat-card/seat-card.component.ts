import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { BREAK_CARD } from '@shared/constants/cards.constants';
import { DelayDirective } from '@shared/directives/delay.directive';
import { IconName } from '@shared/enums/icon-name.enum';
import { type ISeatView, SeatSlot } from '../../models/i-seat-view';

/**
 * The card in front of a seat: dashed while the player thinks, face down once they vote (your
 * own shows you its value), and turned over at the flip, marked as the median, lowest or highest.
 * Its box never changes size, so nothing on the table moves.
 */
@Component({
  selector: 'app-seat-card',
  imports: [IconComponent, DelayDirective],
  templateUrl: './seat-card.component.html',
  styleUrl: './seat-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[attr.data-slot]': 'seat().slot',
    '[attr.data-tone]': 'seat().tone',
  },
})
export class SeatCardComponent {
  /** The seat whose card this is. */
  public readonly seat = input.required<ISeatView>();
  /** Whether the cards are face up. */
  public readonly revealed = input(false);

  /** The value on the face: the revealed card, or your own before the flip. */
  protected readonly face = computed(() => this.seat().card ?? this.seat().ownCard);
  protected readonly up = computed(() => this.revealed() && this.seat().card !== null);
  protected readonly slots = SeatSlot;
  protected readonly breakCard = BREAK_CARD;
  protected readonly coffeeIcon = IconName.Coffee;
}
