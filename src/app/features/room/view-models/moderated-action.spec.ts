import { firstValueFrom, of } from 'rxjs';
import { aRoom, aState } from '../testing/room-fixtures';
import { moderatedAction } from './moderated-action';

describe('moderatedAction', () => {
  it('should write when the person moderates the room', async () => {
    const write = vi.fn(() => of('written'));
    const action = moderatedAction({ view: () => aState() }, 'Writing', write);

    await expect(firstValueFrom(action.run())).resolves.toBe('written');
    expect(action.label).toBe('Writing');
  });

  it('should do nothing when someone else moderates or the room is gone', async () => {
    const write = vi.fn(() => of('written'));
    const someoneElse = aState({ room: aRoom({ moderatorUid: 'other' }) });

    await firstValueFrom(moderatedAction({ view: () => someoneElse }, 'W', write).run(), {
      defaultValue: undefined,
    });
    await firstValueFrom(
      moderatedAction({ view: () => aState({ room: null }) }, 'W', write).run(),
      {
        defaultValue: undefined,
      },
    );

    expect(write).not.toHaveBeenCalled();
  });
});
