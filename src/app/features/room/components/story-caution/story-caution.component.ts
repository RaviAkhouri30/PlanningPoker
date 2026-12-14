import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';

/**
 * The reminder not to type anything confidential, shown before the fields wherever a story's
 * text can be typed. Give the element an `id` and name it in the fields' `aria-describedby`.
 */
@Component({
  selector: 'app-story-caution',
  imports: [IconComponent],
  templateUrl: './story-caution.component.html',
  styleUrl: './story-caution.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoryCautionComponent {
  protected readonly alertIcon = IconName.Alert;
}
