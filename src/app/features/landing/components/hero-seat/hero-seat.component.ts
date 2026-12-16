import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AvatarComponent } from '@shared/components/avatar/avatar.component';
import { DelayDirective } from '@shared/directives/delay.directive';
import { type IStageSeat } from '../../models/hero-stage.constants';

/**
 * One seat at the hero's demo table: the avatar, the name and the card, which turns over in the
 * stage's loop (the host has the logo puck instead). A bottom seat has its card above, facing the
 * mat, and the note under its name.
 */
@Component({
  selector: 'app-hero-seat',
  imports: [AvatarComponent, DelayDirective],
  templateUrl: './hero-seat.component.html',
  styleUrl: './hero-seat.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.seat--bottom]': 'bottom()' },
})
export class HeroSeatComponent {
  /** Who sits here and what they played. */
  public readonly seat = input.required<IStageSeat>();
  /** Seated below the mat: the card goes above the avatar. */
  public readonly bottom = input(false);
}
