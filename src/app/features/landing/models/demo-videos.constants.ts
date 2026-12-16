import { VideoShape } from '@shared/enums/video-shape.enum';

/** One video of the "See it in action" section. */
export interface IDemoVideo {
  /** The YouTube video id. */
  readonly id: string;
  /** What it is, for the player and screen readers. */
  readonly title: string;
  /** The play button's words. */
  readonly label: string;
  /** The line under it. */
  readonly caption: string;
  /** Our own copy of a frame (public/videos), so nothing loads from YouTube before play. */
  readonly poster: string;
  readonly shape: VideoShape;
}

/** The full tour, on a wide screen. */
export const TOUR_VIDEO: IDemoVideo = {
  id: 'BEigPMPvfuw',
  title: 'The full tour of PlanningPoker',
  label: 'Watch the tour',
  caption: 'The full tour: create a room, invite the team, vote, flip and settle.',
  poster: '/videos/tour-poster.webp',
  shape: VideoShape.Wide,
};

/** The YouTube Short, in a phone. */
export const SHORT_VIDEO: IDemoVideo = {
  id: 'TP5QrQOEg8U',
  title: 'Planning poker in 60 seconds',
  label: 'Watch the Short',
  caption: 'The 60-second version, made for phones.',
  poster: '/videos/short-poster.webp',
  shape: VideoShape.Tall,
};
