import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { type IStoryRow } from '../../models/story-row';

/**
 * The moderator's buttons on one story: "Vote" (or "Re-estimate"), Edit, Delete, and the ⋮
 * button that opens the story's status menu (a row the stories table shows under the story).
 */
@Component({
  selector: 'app-story-actions',
  imports: [IconComponent],
  templateUrl: './story-actions.component.html',
  styleUrl: './story-actions.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoryActionsComponent {
  /** The story and how it stands. */
  public readonly row = input.required<IStoryRow>();
  /** Whether this story's status menu is open. */
  public readonly menuOpen = input(false);
  /** The id of the status menu's element, which the ⋮ button controls while it is open. */
  public readonly menuId = input('');

  /** Asked to vote on the story now. */
  public readonly pick = output();
  /** Asked to open the edit dialog. */
  public readonly edit = output();
  /** Asked to delete the story (the page confirms first). */
  public readonly remove = output();
  /** Asked to open or close the status menu. */
  public readonly menuToggle = output();

  protected readonly title = computed(() => this.row().story.title);
  protected readonly editIcon = IconName.Edit;
  protected readonly trashIcon = IconName.Trash;
  protected readonly moreIcon = IconName.More;
}
