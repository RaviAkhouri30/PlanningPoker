import { RailTab } from './rail-tab.enum';
import { TourTarget } from './tour-target.enum';

/** One stop on the room tour. */
export interface ITourStep {
  readonly target: TourTarget;
  readonly title: string;
  readonly text: string;
  /** Only the moderator has this part of the room. */
  readonly moderatorOnly: boolean;
  /** Only people who vote have this part (a facilitating moderator has no cards). */
  readonly votersOnly?: boolean;
  /** The rail tab the step's part lives in: the tour opens it. */
  readonly railTab?: RailTab;
}

/** The tour, in order. Players skip the moderator's steps; a facilitating moderator skips the cards. */
export const TOUR_STEPS: readonly ITourStep[] = [
  {
    target: TourTarget.Invite,
    title: 'Bring your team in',
    text: 'Share the link or the room code. People join with just a name, no account.',
    moderatorOnly: false,
  },
  {
    target: TourTarget.AddStory,
    title: 'Add what to estimate',
    text: 'Add as many stories as you like. Nothing starts until you press Start voting. Start with a ticket key, like PAY-214, to keep it.',
    moderatorOnly: true,
    railTab: RailTab.Stories,
  },
  {
    target: TourTarget.Timer,
    title: 'The countdown',
    text: 'Each round counts down from a minute, and a toast warns at 20 seconds. If the moderator turns on the lock, voting closes at 00:00.',
    moderatorOnly: false,
  },
  {
    target: TourTarget.Table,
    title: 'The table',
    text: 'Everyone sits around the table. Votes land face down and flip together, then pile up by card so you see who chose what and how much the team agrees.',
    moderatorOnly: false,
  },
  {
    target: TourTarget.Table,
    title: 'Your cards',
    text: 'When a round starts, your cards fill the middle of the table. Pick one to vote, or the cup for a break. The arrows and dots under them switch between your cards and the round.',
    moderatorOnly: false,
    votersOnly: true,
  },
  {
    target: TourTarget.Table,
    title: 'Settle the estimate',
    text: 'After the flip, accept the median, tap a quick pick, or type the value the team agreed on. Or vote again.',
    moderatorOnly: true,
  },
  {
    target: TourTarget.Moderator,
    title: 'Run the round',
    text: 'Reset the timer, clear votes, skip a story or stop voting from here, beside the round’s steps. The deck, auto-reveal, the countdown and changing votes after the flip live in Room settings, and carry over to your next room.',
    moderatorOnly: true,
  },
  {
    target: TourTarget.People,
    title: 'Who’s here',
    text: 'See who’s online and who has voted, without seeing their cards.',
    moderatorOnly: false,
    railTab: RailTab.People,
  },
  {
    target: TourTarget.Stories,
    title: 'The stories',
    text: 'What’s next, what’s settled and every estimate so far. The moderator adds, edits and deletes stories here, and sets a status from each story’s ⋮ menu.',
    moderatorOnly: false,
    railTab: RailTab.Stories,
  },
  {
    target: TourTarget.TourButton,
    title: 'That’s it',
    text: 'Replay this tour any time from this menu. In the tour, the arrow keys move between steps and Escape closes it.',
    moderatorOnly: false,
  },
];

/** The preference that says this browser has shown the tour. */
export const TOUR_SEEN_KEY = 'planning-poker.room-tour';

/** Its value once shown; bump it to show a changed tour again. */
export const TOUR_SEEN_VALUE = 'v4';
