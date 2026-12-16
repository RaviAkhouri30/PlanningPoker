import { type RandomSource } from '@core/interfaces/i-random';
import {
  CODE_ALPHABET,
  CODE_HEAD_LENGTH,
  CODE_TAIL_LENGTH,
  FALLBACK_ROOM_SLUG,
  ROOM_ID_SUFFIX_LENGTH,
  ROOM_SLUG_MAX_LENGTH,
} from '@shared/constants/room.constants';

/**
 * @param text Any text, e.g. a room name.
 * @returns Lower-case letters and digits joined by single dashes, at most 32 characters.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '')
    .slice(0, ROOM_SLUG_MAX_LENGTH)
    .replace(/-$/, '');
}

/**
 * @param length How many characters.
 * @param random The random source.
 * @returns Characters from the unambiguous code alphabet.
 */
export function randomCharacters(length: number, random: RandomSource): string {
  return Array.from({ length }, () =>
    CODE_ALPHABET.charAt(Math.floor(random() * CODE_ALPHABET.length)),
  ).join('');
}

/**
 * @param name The room's name.
 * @param random The random source.
 * @returns A readable, hard-to-guess id, e.g. `sprint-42-x7k2qpm4hd9w`.
 */
export function createRoomId(name: string, random: RandomSource): string {
  const slug = slugify(name) || FALLBACK_ROOM_SLUG;
  return `${slug}-${randomCharacters(ROOM_ID_SUFFIX_LENGTH, random).toLowerCase()}`;
}

/**
 * @param random The random source.
 * @returns A code to read aloud, e.g. `X7K2-92QP`.
 */
export function createRoomCode(random: RandomSource): string {
  return `${randomCharacters(CODE_HEAD_LENGTH, random)}-${randomCharacters(CODE_TAIL_LENGTH, random)}`;
}

/**
 * A room id as `createRoomId` makes it: a slug of at most 32 characters, a dash, and 12 characters
 * of `CODE_ALPHABET` in lower case. The same pattern as `currentRoomId` in firestore.rules.
 */
const CURRENT_ROOM_ID = /^[a-z0-9-]{1,32}-[a-hjkmnp-z2-9]{12}$/;

/**
 * @param roomId A room id, e.g. from a link or My rooms.
 * @returns Whether it is a room id of today's form. Rooms from before 1.14.2 have a 6-character
 *   random part, which can be guessed; they are retired, and the rules refuse them (ADR-0017).
 */
export function isCurrentRoomId(roomId: string): boolean {
  return CURRENT_ROOM_ID.test(roomId);
}

/**
 * @param input What someone typed into "Got a code?".
 * @returns The code as stored (upper case, dash after four characters), or `null` when it can't be one.
 */
/**
 * A room's path: `/r/<id>` (`r` is `ROOM_ROUTE_SEGMENT`), with nothing after the id but a query
 * or a fragment, so the join page (`/r/<id>/join`) doesn't match.
 */
const ROOM_PATH = /^\/r\/([^/?#]+)(?:[?#]|$)/;

/**
 * @param url A router URL, e.g. `/r/sprint-42-x7k2abcdefgh`.
 * @returns The room id when the URL opens a room (not its join page), else `null`.
 */
export function roomIdInUrl(url: string): string | null {
  return ROOM_PATH.exec(url)?.[1] ?? null;
}

export function normaliseRoomCode(input: string): string | null {
  const characters = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (characters.length !== CODE_HEAD_LENGTH + CODE_TAIL_LENGTH) {
    return null;
  }
  return `${characters.slice(0, CODE_HEAD_LENGTH)}-${characters.slice(CODE_HEAD_LENGTH)}`;
}

/**
 * @param code A normalised code, e.g. `X7K2-92QP`.
 * @returns Whether a room could have it: every character from the code alphabet, which leaves out
 *   look-alikes such as `0`, `1`, `O` and `I`. No room has any other code, so it needn't be looked
 *   up (and the rules would refuse the look-up).
 */
export function isIssuableRoomCode(code: string): boolean {
  return Array.from(code.replace('-', '')).every((character) => CODE_ALPHABET.includes(character));
}
