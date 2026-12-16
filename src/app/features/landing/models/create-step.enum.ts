/** Where creating a room has got to, in the order it happens. */
export enum CreateStep {
  /** Signing the organiser in as a guest. */
  SignIn = 0,
  /** Writing the room and the organiser's seat. */
  Setup = 1,
  /** Going to the room (its skeleton shows until the guard lets them in). */
  Open = 2,
}
