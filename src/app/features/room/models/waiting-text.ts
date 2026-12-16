/** Names listed in full before the rest are counted. */
const NAMED = 3;

/** @returns "Waiting for Sam", "… for Sam and Jonah", "… for Sam, Jonah and 3 more"; empty for none. */
export function waitingText(names: readonly string[]): string {
  if (names.length === 0) {
    return '';
  }
  if (names.length > NAMED) {
    const rest = names.length - (NAMED - 1);
    return `Waiting for ${names.slice(0, NAMED - 1).join(', ')} and ${String(rest)} more`;
  }
  const last = names.at(-1) ?? '';
  const head = names.slice(0, -1).join(', ');
  const who = head === '' ? last : [head, last].join(' and ');
  return `Waiting for ${who}`;
}
