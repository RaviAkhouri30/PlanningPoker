import { TestBed } from '@angular/core/testing';
import { firstValueFrom, type Observable } from 'rxjs';
import { DeckType } from '@shared/enums/deck-type.enum';
import {
  TEST_NOW,
  roomFields,
  seed,
  stored,
  testBackendProviders,
} from '@shared/testing/test-backend';
import { aRoom, aStory, storyFields } from '../testing/room-fixtures';
import { StoryStatus } from '@shared/enums/story-status.enum';
import { ModerationService } from './moderation.service';

describe('ModerationService', () => {
  let moderation: ModerationService;
  const room = aRoom({ round: 3 });

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: testBackendProviders() });
    await seed({
      'rooms/room-aaaaaaaaaaaa': roomFields({ round: 3, activeStoryId: 's1', roundStartedAt: 0 }),
      'rooms/room-aaaaaaaaaaaa/stories/s1': storyFields({ rounds: 1 }),
      'rooms/room-aaaaaaaaaaaa/stories/s2': storyFields({ order: 2 }),
    });
    moderation = TestBed.inject(ModerationService);
  });

  function run(write: Observable<void>): Promise<void> {
    return firstValueFrom(write, { defaultValue: undefined });
  }

  it('should reveal: mark the round, flip the room and count the round on the story', async () => {
    await run(moderation.reveal(room, aStory('s1', { rounds: 1 })));

    await expect(stored('rooms/room-aaaaaaaaaaaa/rounds/3')).resolves.toEqual({
      storyId: 's1',
      revealed: true,
      revealedAt: TEST_NOW,
    });
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({ revealed: true });
    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      rounds: 2,
    });
  });

  it('should start a new round to vote again', async () => {
    await run(moderation.voteAgain(room));

    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      round: 4,
      revealed: false,
      roundStartedAt: TEST_NOW,
    });
  });

  it('should accept an estimate and clear the table, without starting the next story', async () => {
    await run(moderation.settle(room, aStory('s1'), '5', null));

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      status: 'done',
      estimate: '5',
    });
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      round: 4,
      activeStoryId: null,
    });
  });

  it('should open a round on the next story when the room starts it automatically', async () => {
    await run(moderation.settle(room, aStory('s1'), '5', aStory('s2')));

    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      round: 4,
      activeStoryId: 's2',
    });
  });

  it('should skip a story and clear the table', async () => {
    await run(moderation.settle(room, aStory('s1'), null, null));

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      status: 'skipped',
      estimate: null,
    });
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({ activeStoryId: null });
  });

  it('should select a story, reopening it', async () => {
    await run(moderation.select(room, aStory('s2')));

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s2')).resolves.toMatchObject({
      status: 'pending',
    });
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      activeStoryId: 's2',
      round: 4,
    });
  });

  it('should change the deck, auto-reveal, the join role and the timer', async () => {
    await run(moderation.setDeck(room, DeckType.TShirt));
    await run(moderation.setAutoReveal(room, false));
    await run(moderation.setSpectatorsByDefault(room, true));
    await run(moderation.setAutoStartNext(room, true));
    await run(moderation.setChangeAfterFlip(room, true));
    await run(moderation.resetTimer(room));

    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      deck: 'tshirt',
      round: 4,
      autoReveal: false,
      spectatorsByDefault: true,
      autoStartNext: true,
      changeAfterFlip: true,
      roundStartedAt: TEST_NOW,
    });
  });

  it('should stop voting: drop the round and put the story back to estimate', async () => {
    await run(moderation.stop(room, aStory('s1', { status: StoryStatus.Done })));

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      status: 'pending',
    });
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      round: 4,
      revealed: false,
      activeStoryId: null,
    });
  });

  it('should set a status by hand and clear the estimate when the story is not on the table', async () => {
    await run(moderation.setStatus(room, aStory('s2'), StoryStatus.Blocked));

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s2')).resolves.toMatchObject({
      status: 'blocked',
      estimate: null,
    });
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      round: 3,
      activeStoryId: 's1',
    });
  });

  it('should end the round when the story on the table gets a status by hand', async () => {
    await run(moderation.setStatus(room, aStory('s1'), StoryStatus.NeedsInfo));

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      status: 'needs-info',
    });
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      round: 4,
      activeStoryId: null,
    });
  });

  it('should delete a story that is not on the table and leave the round alone', async () => {
    await run(moderation.remove(room, aStory('s2')));

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s2')).resolves.toBeNull();
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      round: 3,
      activeStoryId: 's1',
    });
  });

  it('should end the round when the story on the table is deleted', async () => {
    await run(moderation.remove(room, aStory('s1')));

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toBeNull();
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({
      round: 4,
      activeStoryId: null,
    });
  });
});
