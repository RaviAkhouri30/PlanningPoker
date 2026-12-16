import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { ROOM_MESSAGES } from '../../models/room-messages.constants';

/** Face-down cards drawn in the pot at most, however many have voted. */
const POT_MAX = 5;
/** The progress ring's circumference (r = 26). */
const RING_LENGTH = 163.4;

/**
 * The middle of the table while a round is open: the face-down pot, a progress ring, how many
 * have voted, whom the round waits for, whether the cards flip by themselves, and the
 * moderator's Reveal.
 */
@Component({
  selector: 'app-round-status',
  imports: [IconComponent],
  templateUrl: './round-status.component.html',
  styleUrl: './round-status.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoundStatusComponent {
  /** Players who have voted. */
  public readonly votedCount = input(0);
  /** Players at the table. */
  public readonly playerCount = input(0);
  /** "Waiting for Sam and Jonah". */
  public readonly waitingFor = input('');
  /** Whether the cards flip once everyone has voted. */
  public readonly autoReveal = input(true);
  /** Whether Reveal shows. */
  public readonly isModerator = input(false);
  /** This person doesn't vote (a spectator): the round says they are watching. */
  public readonly watching = input(false);

  /** Asked to flip the cards. */
  public readonly reveal = output();

  protected readonly pot = computed(() =>
    Array.from({ length: Math.min(this.votedCount(), POT_MAX) }, (_, index) => index),
  );
  protected readonly everyone = computed(
    () => this.playerCount() > 0 && this.votedCount() >= this.playerCount(),
  );
  protected readonly ringLength = RING_LENGTH;
  protected readonly ringOffset = computed(() => {
    const share = this.playerCount() === 0 ? 0 : this.votedCount() / this.playerCount();
    return (RING_LENGTH * (1 - Math.min(1, share))).toFixed(1);
  });
  protected readonly detail = computed(() =>
    this.everyone() ? ROOM_MESSAGES.everyone : this.waitingFor(),
  );
  protected readonly hint = computed(() => {
    if (this.isModerator()) {
      return this.autoReveal() ? ROOM_MESSAGES.autoOn : ROOM_MESSAGES.autoOff;
    }
    return this.watching() ? ROOM_MESSAGES.spectating : '';
  });
  protected readonly eyeIcon = IconName.Eye;
}
