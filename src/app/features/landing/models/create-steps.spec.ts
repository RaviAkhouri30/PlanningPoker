import { CreateStep } from './create-step.enum';
import { StepState, createStepRows } from './create-steps';

describe('createStepRows', () => {
  it('should word the steps done, under way and still to come', () => {
    expect(createStepRows(CreateStep.Setup, ' Sprint 42 ')).toEqual([
      { state: StepState.Done, text: 'Signed you in as a guest' },
      { state: StepState.Now, text: 'Setting up Sprint 42…' },
      { state: StepState.Next, text: 'Opening the room' },
    ]);
  });

  it('should call a room without a name "your room"', () => {
    expect(createStepRows(CreateStep.SignIn, '').at(1)?.text).toBe('Setting up your room');
  });

  it('should mark every earlier step done on the last one', () => {
    expect(createStepRows(CreateStep.Open, 'X').map((row) => row.state)).toEqual([
      StepState.Done,
      StepState.Done,
      StepState.Now,
    ]);
  });
});
