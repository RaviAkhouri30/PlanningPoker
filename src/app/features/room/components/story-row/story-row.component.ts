import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MenuComponent } from '@shared/components/menu/menu.component';
import { type StoryStatus } from '@shared/enums/story-status.enum';
import { type IStoryRow } from '../../models/story-row';
import { StoryRowStatus } from '../../models/story-row-status.enum';
import {
  StoryMenuAction,
  actionOfMenuId,
  statusOfMenuId,
  storyMenu,
} from '../../models/story-menu';

/**
 * One story in the rail: key, title, status (with the round or the estimate), and for the
 * moderator "Vote" and the ⋮ menu (Edit, status, Delete).
 */
@Component({
  selector: 'app-story-row',
  imports: [MenuComponent],
  templateUrl: './story-row.component.html',
  styleUrl: './story-row.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.story-row--now]': 'row().status === voting',
    '[attr.aria-current]': "row().status === voting ? 'true' : null",
  },
})
export class StoryRowComponent {
  /** The story and how it stands. */
  public readonly row = input.required<IStoryRow>();
  /** Whether this person moderates: shows Vote and the menu. */
  public readonly isModerator = input(false);
  /** Whether the round's cards are face up: the round shown counts the open one until then. */
  public readonly revealed = input(false);

  /** Asked to vote on this story now. */
  public readonly storyPick = output();
  /** Asked to edit this story. */
  public readonly storyEdit = output();
  /** Asked to delete this story (the page confirms first). */
  public readonly storyDelete = output();
  /** A status was picked from the menu. */
  public readonly statusPick = output<StoryStatus>();

  protected readonly voting = StoryRowStatus.Voting;
  protected readonly round = computed(() => this.row().story.rounds + (this.revealed() ? 0 : 1));
  protected readonly menu = computed(() => storyMenu(this.row().story));
  protected readonly menuLabel = computed(() => `Story actions: ${this.row().story.title}`);

  /** Routes a menu pick to the matching output. */
  protected onMenu(id: string): void {
    const action = actionOfMenuId(id);
    const status = statusOfMenuId(id);
    if (action === StoryMenuAction.Edit) {
      this.storyEdit.emit();
    } else if (action === StoryMenuAction.Delete) {
      this.storyDelete.emit();
    } else if (status !== null) {
      this.statusPick.emit(status);
    }
  }
}
