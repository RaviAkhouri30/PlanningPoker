import { CreateStep } from './create-step.enum';

/** How far a step has got. */
export enum StepState {
  Done = 'done',
  Now = 'now',
  Next = 'next',
}

/** One line of the progress list shown while a room is created. */
export interface ICreateStepRow {
  readonly state: StepState;
  readonly text: string;
}

/**
 * @param current The step under way.
 * @param roomName The room's name, for "Setting up Sprint 42…".
 * @returns The three steps, worded for whether they are done, under way or still to come.
 */
export function createStepRows(current: CreateStep, roomName: string): readonly ICreateStepRow[] {
  const name = roomName.trim() || 'your room';
  const words: readonly (readonly [CreateStep, string, string])[] = [
    [CreateStep.SignIn, 'Signed you in as a guest', 'Signing you in as a guest…'],
    [CreateStep.Setup, `Set up ${name}`, `Setting up ${name}…`],
    [CreateStep.Open, 'Opened the room', 'Opening the room…'],
  ];
  return words.map(([step, done, now]) => {
    if (step < current) {
      return { state: StepState.Done, text: done };
    }
    return step === current
      ? { state: StepState.Now, text: now }
      : { state: StepState.Next, text: now.replace('…', '') };
  });
}
