import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { type Story } from '@shared/models/story.model';
import { TablePhase } from '../../models/table-phase.enum';

/** One stop on the round's stepper. */
interface IStep {
  readonly label: string;
  /** Passed, current, or still to come. */
  readonly state: 'done' | 'now' | 'next';
}

const STEPS = ['Vote', 'Reveal', 'Settle'] as const;

/**
 * The line above the table: the story's key and title, where it sits in the list, the round, and
 * a quiet Vote — Reveal — Settle stepper showing where the round is. Not interactive.
 */
@Component({
  selector: 'app-round-bar',
  templateUrl: './round-bar.component.html',
  styleUrl: './round-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoundBarComponent {
  /** The story on the table, or up next. */
  public readonly story = input.required<Story>();
  /** Every story, in list order. */
  public readonly stories = input.required<readonly Story[]>();
  /** What the table shows: sets the stepper. */
  public readonly phase = input(TablePhase.Idle);

  protected readonly position = computed(() => this.stories().indexOf(this.story()) + 1);
  /** The story's own round: its finished rounds, plus the open one until it flips. */
  protected readonly round = computed(
    () => this.story().rounds + (this.phase() === TablePhase.Revealed ? 0 : 1),
  );
  protected readonly voting = computed(
    () => this.phase() === TablePhase.Voting || this.phase() === TablePhase.Revealed,
  );
  protected readonly steps = computed((): readonly IStep[] => {
    const current = this.phase() === TablePhase.Revealed ? 1 : 0;
    return STEPS.map((label, index) => ({
      label,
      state: stateOf(index, current, this.voting()),
    }));
  });
}

function stateOf(index: number, current: number, running: boolean): IStep['state'] {
  if (!running || index > current) {
    return 'next';
  }
  return index === current ? 'now' : 'done';
}
