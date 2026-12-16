import { CreateOrigin } from './create-origin.enum';
import { CreateStep } from './create-step.enum';

/** What the landing page's forms are doing. */
export interface ILandingState {
  /** A room is being created. */
  readonly creating: boolean;
  /** How far creating has got, while `creating`. */
  readonly createStep: CreateStep;
  /** Why the last try to create a room failed, shown by the button until the next try, or `null`. */
  readonly createError: string | null;
  /** The form that asked for the last room, the only one that shows `createError`. */
  readonly createOrigin: CreateOrigin;
  /** A code is being looked up. */
  readonly joining: boolean;
  /** Why the code can't be used, or `null`. */
  readonly codeError: string | null;
}

/** Nothing in progress, no errors. */
export const IDLE_LANDING: ILandingState = {
  creating: false,
  createStep: CreateStep.SignIn,
  createError: null,
  createOrigin: CreateOrigin.Hero,
  joining: false,
  codeError: null,
};
