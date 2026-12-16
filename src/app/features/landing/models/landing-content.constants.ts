import { IconName } from '@shared/enums/icon-name.enum';
import { StageTone } from './hero-stage.constants';

/** One numbered step of "How it works". */
export interface IStep {
  readonly title: string;
  readonly text: string;
}

/** One feature card. */
export interface IFeature {
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
  readonly chips: readonly string[];
}

/** One bar of the smart-voting example: a card and how many voted it. */
export interface IVoteBar {
  readonly card: string;
  readonly count: string;
  /** Its share of the votes, for the bar's width. */
  readonly percent: number;
  readonly tone: StageTone;
}

/** One question of the FAQ. */
export interface IQuestion {
  readonly question: string;
  readonly answer: string;
}

/** One row of the comparison table. */
export interface IComparison {
  readonly feature: string;
  readonly ours: string;
  readonly typical: string;
}

/** Copy from the design's landing page (Main.dc.html). */
export const STEPS: readonly IStep[] = [
  {
    title: 'Pick a name',
    text: 'A nickname is fine: no email, no password. You become the moderator of a fresh room straight away.',
  },
  {
    title: 'Share the link',
    text: 'Paste it in Slack or Teams, or read out the six-character code. Teammates join as players or spectators.',
  },
  {
    title: 'Vote, flip, agree',
    text: 'Cards stay hidden until everyone has voted. Then they flip together and you accept the estimate in one click.',
  },
];

/** The wide smart-voting panel: its copy, an example result and the figures under it. */
export const SMART_VOTING = {
  title: 'Smart voting',
  text: 'After the flip, PlanningPoker shows the average, the spread and an agreement score, suggests the nearest card, and names the two furthest-apart voters so the right people explain first.',
  /** The same round as the hero's table: 3 once, 5 three times, 8 once. */
  bars: [
    { card: '3', count: '1 vote', percent: 20, tone: StageTone.Low },
    { card: '5', count: '3 votes', percent: 60, tone: StageTone.Median },
    { card: '8', count: '1 vote', percent: 20, tone: StageTone.High },
  ] satisfies readonly IVoteBar[],
  chips: ['Average 5.2', '60% agreement', 'Suggested 5', 'Hear from Leo (3) and Jonah (8) first'],
} as const;

export const FEATURES: readonly IFeature[] = [
  {
    icon: IconName.Eye,
    title: 'Auto-reveal',
    text: 'Cards flip the moment the last player votes. Or turn it off and reveal when you are ready.',
    chips: [],
  },
  {
    icon: IconName.Cards,
    title: 'Multiple scales',
    text: 'Switch decks mid-session without losing anyone.',
    chips: ['Modified Fibonacci', 'Fibonacci', 'T-shirt', 'Powers of 2'],
  },
  {
    icon: IconName.Clock,
    title: 'Timer & moderator tools',
    text: 'Reset the timer, flip cards, clear votes or skip a story. Moderator controls stay out of everyone else’s way.',
    chips: [],
  },
  {
    icon: IconName.Users,
    title: 'Players & spectators',
    text: 'Stakeholders can watch without a card in hand, and see who is still thinking at a glance.',
    chips: [],
  },
];

export const GUEST_PERKS: readonly string[] = [
  'Create rooms instantly, up to 20 a day',
  'Shareable link and room code',
  'All decks, timer and smart voting',
  'Players and spectators',
];

export const ACCOUNT_PERKS: readonly string[] = [
  'Permanent rooms with the same link every sprint',
  'Full history of sessions and summaries',
  'Backlog and chat integrations',
  'Custom decks and team templates',
];

export const COMPARISONS: readonly IComparison[] = [
  { feature: 'Join without an account', ours: 'Yes', typical: 'Often requires sign-up' },
  {
    feature: 'Cards hidden until the flip',
    ours: 'Yes, enforced by the server',
    typical: 'Usually',
  },
  { feature: 'Smart voting & outlier hints', ours: 'Yes', typical: 'Rare' },
  { feature: 'Multiple scales', ours: 'Yes', typical: 'Usually' },
];

export const QUESTIONS: readonly IQuestion[] = [
  {
    question: 'Do I need an account?',
    answer:
      'No. Enter a name and you have a room and a link. Accounts, coming soon, add saved history and permanent rooms.',
  },
  {
    question: 'Can anyone see my vote before the reveal?',
    answer:
      'No. Others only see that you have voted, and the server refuses to hand out a card before its round is revealed.',
  },
  {
    question: 'Can people just watch?',
    answer: 'Yes. Join as a spectator to follow the session without a card in hand.',
  },
];
