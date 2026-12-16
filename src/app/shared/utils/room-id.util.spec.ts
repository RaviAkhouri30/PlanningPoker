import {
  createRoomCode,
  createRoomId,
  isCurrentRoomId,
  normaliseRoomCode,
  roomIdInUrl,
  randomCharacters,
  slugify,
  isIssuableRoomCode,
} from './room-id.util';

describe('room ids and codes', () => {
  const first = (): number => 0;

  it('should slugify a name into lower-case words', () => {
    expect(slugify('  Sprint 42 · Planning! ')).toBe('sprint-42-planning');
  });

  it('should cut a long slug without a trailing dash', () => {
    expect(slugify('a'.repeat(31) + ' bcd')).toBe('a'.repeat(31));
  });

  it('should draw characters from the code alphabet', () => {
    expect(randomCharacters(3, first)).toBe('AAA');
    expect(randomCharacters(1, () => 0.999)).toBe('9');
  });

  it('should build a room id from the slug and a random suffix', () => {
    expect(createRoomId('Sprint 42', first)).toBe('sprint-42-aaaaaaaaaaaa');
  });

  it('should fall back to "room" when the name has no letters or digits', () => {
    expect(createRoomId('···', first)).toBe('room-aaaaaaaaaaaa');
  });

  it('should build a code of four and four characters', () => {
    expect(createRoomCode(first)).toBe('AAAA-AAAA');
  });

  it.each([
    ['x7k2-92qp', 'X7K2-92QP'],
    [' X7K292QP ', 'X7K2-92QP'],
  ])('should normalise %s to %s', (input, code) => {
    expect(normaliseRoomCode(input)).toBe(code);
  });

  it('should reject input that cannot be a code', () => {
    expect(['X7K2', 'X7K2-92Q', 'X7K2-92QPA'].map(normaliseRoomCode)).toEqual([null, null, null]);
  });

  it('should reject a six-character code: those rooms are retired', () => {
    expect(normaliseRoomCode('x7k2-92')).toBeNull();
  });

  it('should take every id createRoomId makes as current', () => {
    const ids = ['Sprint 42', '···', 'x'.repeat(40)].map((name) => createRoomId(name, () => 0.999));

    expect(ids.every(isCurrentRoomId)).toBe(true);
  });

  it('should take only ids with a 12-character random part from the code alphabet', () => {
    expect(
      [
        'sprint-42-x7k2qp',
        'sprint-42-x7k2qpm4hd9',
        'sprint-42-x7k2qpm4hd9wz',
        'sprint-42-x7k2qpm4hd0w',
        'Sprint-42-x7k2qpm4hd9w',
        '-x7k2qpm4hd9w',
        'sprint/42-x7k2qpm4hd9w',
      ].map(isCurrentRoomId),
    ).toEqual([false, false, false, false, false, false, false]);
    expect(isCurrentRoomId('sprint-42-x7k2qpm4hd9w')).toBe(true);
  });

  it('should read the room id from a room URL but not from its join page or other pages', () => {
    expect(
      [
        '/r/sprint-42-x7k2qpm4hd9w',
        '/r/sprint-42-x7k2qpm4hd9w?x=1',
        '/r/abc/join',
        '/rooms',
        '/',
      ].map(roomIdInUrl),
    ).toEqual(['sprint-42-x7k2qpm4hd9w', 'sprint-42-x7k2qpm4hd9w', null, null, null]);
  });

  it.each([
    ['X7K2-92QP', true],
    ['ZZZZ-0000', false],
    ['QQQQ-1111', false],
    ['OIIO-ABCD', false],
  ])('should say whether %s could belong to a room', (code, issuable) => {
    expect(isIssuableRoomCode(code)).toBe(issuable);
  });
});
