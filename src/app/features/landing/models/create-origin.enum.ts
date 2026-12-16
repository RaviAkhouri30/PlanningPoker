/** Which of the page's two create forms asked for the room, so only that one shows a failure. */
export enum CreateOrigin {
  /** The card in the hero. */
  Hero = 'hero',
  /** The closing call to action at the foot of the page. */
  Closing = 'closing',
}
