import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { ROUND_TOOL_LABELS } from '../../models/room-messages.constants';

/**
 * The moderator's round tools, in the round bar: Reset timer always, and while a story is on the
 * table Clear votes, Skip story and Stop voting. Icons alone on a phone.
 */
@Component({
  selector: 'app-round-tools',
  imports: [IconComponent],
  templateUrl: './round-tools.component.html',
  styleUrl: './round-tools.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoundToolsComponent {
  /** Whether a round is running on a story: the story's tools show. */
  public readonly hasStory = input(false);
  /** Whether time ran out and voting is locked: Reset timer stands out. */
  public readonly timeUp = input(false);

  /** Asked to clear the round's votes. */
  public readonly voteAgain = output();
  /** Asked to restart the countdown. */
  public readonly resetTimer = output();
  /** Asked to skip the story. */
  public readonly skip = output();
  /** Asked to end the round without settling. */
  public readonly stopVoting = output();

  protected readonly icons = IconName;
  protected readonly labels = ROUND_TOOL_LABELS;
}
