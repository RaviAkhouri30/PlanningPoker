import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';

/** The moderator's round tools in the control panel: Clear votes, Reset timer, Skip, Stop voting. */
@Component({
  selector: 'app-round-tools',
  imports: [IconComponent],
  templateUrl: './round-tools.component.html',
  styleUrl: './round-tools.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoundToolsComponent {
  /** Whether a round is running on a story. */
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
}
