import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { WidthPercentDirective } from '@shared/directives/width-percent.directive';
import { IconName } from '@shared/enums/icon-name.enum';
import { FEATURES, SMART_VOTING } from '../../models/landing-content.constants';

/**
 * "Features": one wide smart-voting panel with an example result (its vote bars and figures), then
 * the other features as plain rows.
 */
@Component({
  selector: 'app-feature-grid',
  imports: [IconComponent, WidthPercentDirective],
  templateUrl: './feature-grid.component.html',
  styleUrl: './feature-grid.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeatureGridComponent {
  protected readonly smart = SMART_VOTING;
  protected readonly features = FEATURES;
  protected readonly sparkleIcon = IconName.Sparkle;
  /** The smart-voting chip drawn in the accent colour. */
  protected readonly suggestedChip = 2;
  /** The smart-voting chip drawn as a hint. */
  protected readonly hintChip = 3;
}
