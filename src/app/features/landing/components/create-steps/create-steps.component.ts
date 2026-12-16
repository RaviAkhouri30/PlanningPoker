import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { CreateStep } from '../../models/create-step.enum';
import { StepState, createStepRows } from '../../models/create-steps';

/**
 * What happens while a room is created, in the create button's place: signed in, setting the room
 * up, opening it. A polite live region, so a screen reader hears each step once.
 */
@Component({
  selector: 'app-create-steps',
  imports: [IconComponent],
  templateUrl: './create-steps.component.html',
  styleUrl: './create-steps.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateStepsComponent {
  /** The step under way. */
  public readonly step = input(CreateStep.SignIn);
  /** The room's name as typed. */
  public readonly roomName = input('');

  protected readonly rows = computed(() => createStepRows(this.step(), this.roomName()));
  protected readonly current = computed(
    () => this.rows().find((row) => row.state === StepState.Now)?.text ?? '',
  );
  protected readonly states = StepState;
  protected readonly checkIcon = IconName.Check;
}
