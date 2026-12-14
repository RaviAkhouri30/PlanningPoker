/** The emulator's REST API; `Bearer owner` skips the rules there, and works nowhere else. */
const DOCUMENTS =
  'http://127.0.0.1:8080/v1/projects/demo-planning-poker/databases/(default)/documents';

interface IQueryRow {
  readonly document?: { readonly name: string };
}

/**
 * @param roomId The room.
 * @param collection `participants`, `stories` or `votes`.
 * @returns How many of them are stored under the room, whether or not the room itself still is.
 */
export async function countStored(roomId: string, collection: string): Promise<number> {
  const response = await fetch(`${DOCUMENTS}:runQuery`, {
    method: 'POST',
    headers: { authorization: 'Bearer owner', 'content-type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: { from: [{ collectionId: collection, allDescendants: true }] },
    }),
  });
  const rows = (await response.json()) as readonly IQueryRow[];
  return rows.filter((row) => row.document?.name.includes(`/rooms/${roomId}/`)).length;
}
