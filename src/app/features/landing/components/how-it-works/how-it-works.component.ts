import { ChangeDetectionStrategy, Component } from '@angular/core';
import { STEPS } from '../../models/landing-content.constants';

/**
 * "How it works": the three numbered steps, each numbered by a small hand of cards with its own
 * card picked, as in the room's card picker.
 */
@Component({
  selector: 'app-how-it-works',
  templateUrl: './how-it-works.component.html',
  styleUrl: './how-it-works.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HowItWorksComponent {
  protected readonly steps = STEPS;
  /** One card per step, numbered. */
  protected readonly cards = STEPS.map((_, index) => String(index + 1));
}
