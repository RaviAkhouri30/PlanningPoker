import { waitingText } from './waiting-text';

describe('waitingText', () => {
  it.each([
    [[], ''],
    [['Sam'], 'Waiting for Sam'],
    [['Sam', 'Jonah'], 'Waiting for Sam and Jonah'],
    [['Sam', 'Jonah', 'Ana'], 'Waiting for Sam, Jonah and Ana'],
    [['Sam', 'Jonah', 'Ana', 'Leo', 'Kai'], 'Waiting for Sam, Jonah and 3 more'],
  ])('should name %j as "%s"', (names, text) => {
    expect(waitingText(names)).toBe(text);
  });
});
