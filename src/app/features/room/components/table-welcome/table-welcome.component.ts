import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { ROOM_MESSAGES } from '../../models/room-messages.constants';

/** A headline, a line under it, and the action that moves the room on. */
interface IWelcome {
  readonly title: string;
  readonly text: string;
  readonly action: WelcomeAction | null;
}

/** What the welcome's button does. */
enum WelcomeAction {
  Start = 'start',
  Add = 'add',
}

/**
 * The middle of the table with no round running: the room waits for its team ("Your table is
 * ready" with the link), for a story, or for Start voting.
 */
@Component({
  selector: 'app-table-welcome',
  imports: [IconComponent],
  templateUrl: './table-welcome.component.html',
  styleUrl: './table-welcome.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableWelcomeComponent {
  /** No player has joined yet: show the link. */
  public readonly waitingForTeam = input(false);
  /** A story waits for Start voting. */
  public readonly hasUpNext = input(false);
  /** Stories settled so far. */
  public readonly settledCount = input(0);
  /** Whether this person moderates. */
  public readonly isModerator = input(false);
  /** The room's link, without the scheme. */
  public readonly link = input('');

  /** Asked to open the round on the story up next. */
  public readonly startVoting = output();
  /** Asked to open the "Add a story" dialog. */
  public readonly addStory = output();
  /** Asked to copy the room's link. */
  public readonly copyLink = output();

  protected readonly welcome = computed((): IWelcome => {
    const mod = this.isModerator();
    if (this.waitingForTeam()) {
      return mod
        ? { title: ROOM_MESSAGES.tableReady, text: ROOM_MESSAGES.tableReadyText, action: null }
        : { title: ROOM_MESSAGES.noPlayers, text: ROOM_MESSAGES.waitPlayers, action: null };
    }
    if (this.hasUpNext()) {
      const text = mod ? ROOM_MESSAGES.pressStart : ROOM_MESSAGES.waitingToStart;
      return { title: ROOM_MESSAGES.readyToVote, text, action: mod ? WelcomeAction.Start : null };
    }
    const action = mod ? WelcomeAction.Add : null;
    if (this.settledCount() > 0) {
      const text = `${String(this.settledCount())} ${ROOM_MESSAGES.settledSuffix}`;
      return { title: ROOM_MESSAGES.allEstimated, text, action };
    }
    const text = mod ? ROOM_MESSAGES.firstStoryModerator : ROOM_MESSAGES.firstStoryPlayer;
    return { title: ROOM_MESSAGES.noStory, text, action };
  });
  protected readonly addLabel = computed(() =>
    this.settledCount() > 0 ? ROOM_MESSAGES.addAnotherStory : ROOM_MESSAGES.addFirstStory,
  );
  protected readonly actions = WelcomeAction;
  protected readonly icons = IconName;
}
