import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  STAGE_BOTTOM,
  STAGE_FIGURES_END,
  STAGE_FIGURES_START,
  STAGE_PILES,
  STAGE_TOP,
} from '../../models/hero-stage.constants';
import { HeroFloatsComponent } from '../hero-floats/hero-floats.component';
import { HeroSeatComponent } from '../hero-seat/hero-seat.component';

/**
 * The hero's demo: the room's own white table on a loop. The cards wait face down, turn over one
 * after another, then the mat shows the piles, the figures and who to hear from first. Without
 * motion it shows that result and stays still. Decorative, so hidden from screen readers.
 */
@Component({
  selector: 'app-hero-stage',
  imports: [HeroSeatComponent, HeroFloatsComponent],
  templateUrl: './hero-stage.component.html',
  styleUrl: './hero-stage.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class HeroStageComponent {
  protected readonly top = STAGE_TOP;
  protected readonly bottom = STAGE_BOTTOM;
  protected readonly piles = STAGE_PILES;
  protected readonly figuresStart = STAGE_FIGURES_START;
  protected readonly figuresEnd = STAGE_FIGURES_END;
}
