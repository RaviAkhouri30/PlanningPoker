import { Animal } from '@shared/enums/animal.enum';

/** How a card stands in the demo's result: the median, or the lowest or highest vote. */
export enum StageTone {
  Median = 'median',
  Low = 'low',
  High = 'high',
}

/** One seat at the hero's demo table: the room's own table after a flip. */
export interface IStageSeat {
  readonly name: string;
  readonly colour: number;
  readonly animal: Animal;
  /** The card they played, or `null` for the host, who facilitates and doesn't vote. */
  readonly card: string | null;
  readonly tone: StageTone | null;
  /** The line under the name once the cards are up ("Lowest", "Hosting"), or `''`. */
  readonly note: string;
  /** When its card turns over in the loop, in ms: one after another, as in the room. */
  readonly delay: number;
}

/** One pile on the demo's mat: the card, its label and how many voted it. */
export interface IStagePile {
  readonly card: string;
  readonly tag: string;
  readonly count: string;
  readonly tone: StageTone;
}

/** One figure beside the piles: "Average 5.2". */
export interface IStageFigure {
  readonly label: string;
  readonly value: string;
}

/** The room's flip staggers each card by this much (02-design, motion), in ms. */
const FLIP_STAGGER_MS = 40;

/** The demo table's top row. */
export const STAGE_TOP: readonly IStageSeat[] = [
  { name: 'Mira', colour: 2, animal: Animal.Panda, card: '5', tone: StageTone.Median, note: '' },
  { name: 'Sam', colour: 3, animal: Animal.Rabbit, card: '5', tone: StageTone.Median, note: '' },
  { name: 'Ana', colour: 4, animal: Animal.Owl, card: '5', tone: StageTone.Median, note: '' },
].map((seat, index) => ({ ...seat, delay: index * FLIP_STAGGER_MS }));

/** The demo table's bottom row, the host in the middle. */
export const STAGE_BOTTOM: readonly IStageSeat[] = [
  { name: 'Leo', colour: 1, animal: Animal.Fox, card: '3', tone: StageTone.Low, note: 'Lowest' },
  { name: 'Alex', colour: 0, animal: Animal.Bear, card: null, tone: null, note: 'Hosting' },
  {
    name: 'Jonah',
    colour: 5,
    animal: Animal.Lion,
    card: '8',
    tone: StageTone.High,
    note: 'Highest',
  },
].map((seat, index) => ({ ...seat, delay: (STAGE_TOP.length + index) * FLIP_STAGGER_MS }));

/** The piles the votes form on the mat: 3 once, 5 three times, 8 once. */
export const STAGE_PILES: readonly IStagePile[] = [
  { card: '3', tag: 'Low', count: '1 vote', tone: StageTone.Low },
  { card: '5', tag: 'Median', count: '3 votes', tone: StageTone.Median },
  { card: '8', tag: 'High', count: '1 vote', tone: StageTone.High },
];

/** The figures left of the piles. */
export const STAGE_FIGURES_START: readonly IStageFigure[] = [
  { label: 'Average', value: '5.2' },
  { label: 'Median', value: '5' },
];

/** The figures right of the piles. */
export const STAGE_FIGURES_END: readonly IStageFigure[] = [
  { label: 'Range', value: '3–8' },
  { label: 'Agreement', value: '60%' },
];

/** How long each "joined" toast owns the corner before the next person arrives, in ms. */
export const JOIN_SLOT_MS = 2500;

/** One "X joined via link" toast in the hero's join loop. */
export interface IStageJoin {
  readonly seat: IStageSeat;
  readonly label: string;
  /** When this toast's slot starts in the loop, in ms. */
  readonly delay: number;
}

/** Everyone but the host joins in turn: one toast at a time, each shown then hidden. */
export const STAGE_JOINS: readonly IStageJoin[] = [...STAGE_TOP, ...STAGE_BOTTOM]
  .filter((seat) => seat.card !== null)
  .map((seat, index) => ({
    seat,
    label: `${seat.name} joined via link`,
    delay: index * JOIN_SLOT_MS,
  }));
