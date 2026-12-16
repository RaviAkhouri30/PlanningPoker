import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AvatarComponent } from '@shared/components/avatar/avatar.component';
import { DelayDirective } from '@shared/directives/delay.directive';
import { STAGE_JOINS } from '../../models/hero-stage.constants';

/**
 * The toasts over the hero's demo table: one for each person joining, one after another.
 * Demo data, on purpose (owner's call, AIDLC 0005).
 */
@Component({
  selector: 'app-hero-floats',
  imports: [AvatarComponent, DelayDirective],
  templateUrl: './hero-floats.component.html',
  styleUrl: './hero-floats.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroFloatsComponent {
  protected readonly joins = STAGE_JOINS;
}
