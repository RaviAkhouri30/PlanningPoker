/**
 * YouTube's privacy-enhanced player: it sets no cookies until the video plays. The page loads it
 * only when someone presses play (VideoEmbedComponent), so visiting the site sends nothing to
 * YouTube.
 */
export const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com/embed/';

/** Start at once (the press was the intent), stay inline on iPhones, related videos from us only. */
export const YOUTUBE_EMBED_PARAMS = '?autoplay=1&playsinline=1&rel=0';

/** A YouTube video id: 11 letters, digits, `-` or `_`. Anything else never reaches the player. */
export const YOUTUBE_ID_PATTERN = /^[\w-]{11}$/;

/** A video frame's long and short sides, in px: the poster's size, so the page doesn't shift. */
export const VIDEO_FRAME = { long: 960, short: 540 } as const;
