import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import {
  MANUAL_STORY_STATUSES,
  STORY_STATUS_LABELS,
} from '@shared/constants/story-status.constants';
import { IconName } from '@shared/enums/icon-name.enum';
import { type StoryStatus } from '@shared/enums/story-status.enum';
import { type Story } from '@shared/models/story.model';

/** One choice in the status menu. */
interface IStatusChoice {
  readonly status: StoryStatus;
  readonly label: string;
}

/**
 * A story's status menu, opened by its ⋮ button: every status but "Estimated" (only a vote sets
 * that), the current one marked. It opens inline under the story, pushing the rows below down,
 * so it never covers another row's buttons. Escape closes it.
 */
@Component({
  selector: 'app-story-status-menu',
  imports: [IconComponent],
  templateUrl: './story-status-menu.component.html',
  styleUrl: './story-status-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'menuClose.emit()' },
})
export class StoryStatusMenuComponent {
  /** The story whose status is being set. */
  public readonly story = input.required<Story>();

  /** A status was picked. */
  public readonly statusPick = output<StoryStatus>();
  /** Asked to close without picking (Escape or Close). */
  public readonly menuClose = output();

  protected readonly choices: readonly IStatusChoice[] = MANUAL_STORY_STATUSES.map((status) => ({
    status,
    label: STORY_STATUS_LABELS.get(status) ?? status,
  }));
  protected readonly checkIcon = IconName.Check;
  protected readonly closeIcon = IconName.Close;
}
