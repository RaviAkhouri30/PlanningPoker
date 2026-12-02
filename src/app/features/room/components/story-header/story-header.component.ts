import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { FULL_PERCENT } from '@shared/constants/voting.constants';
import { WidthPercentDirective } from '@shared/directives/width-percent.directive';
import { IconName } from '@shared/enums/icon-name.enum';
import { type Story } from '@shared/models/story.model';
import { ROOM_MESSAGES } from '../../models/room-messages.constants';

/**
 * The story on the table ("Now estimating") or the next one to vote on ("Up next"), with the
 * session's progress. The moderator's one prominent button lives here: "Start voting" opens a
 * round on the story; while it runs, the same button reads "Stop voting" and cancels it.
 */
@Component({
  selector: 'app-story-header',
  imports: [WidthPercentDirective, IconComponent],
  templateUrl: './story-header.component.html',
  styleUrl: './story-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoryHeaderComponent {
  public readonly story = input.required<Story>();
  /** Every story, in list order. */
  public readonly stories = input.required<readonly Story[]>();
  /** The deck's name. */
  public readonly deckLabel = input.required<string>();
  /** Whether a round is running on `story` (else it is up next). */
  public readonly voting = input(false);
  /** Whether this person moderates, and so starts and stops voting. */
  public readonly canControl = input(false);

  /** Asked to open a round on the story. */
  public readonly startVoting = output();
  /** Asked to cancel the running round. */
  public readonly stopVoting = output();

  protected readonly position = computed(() => this.stories().indexOf(this.story()) + 1);
  protected readonly settled = computed(
    () => this.stories().filter((story) => !story.isOpen).length,
  );
  protected readonly percent = computed(() =>
    this.stories().length === 0
      ? 0
      : Math.round((this.settled() / this.stories().length) * FULL_PERCENT),
  );
  protected readonly eyebrow = computed(() => (this.voting() ? 'Now estimating' : 'Up next'));
  protected readonly waiting = ROOM_MESSAGES.waitingToStart;
  protected readonly playIcon = IconName.Play;
  protected readonly stopIcon = IconName.Stop;
}
