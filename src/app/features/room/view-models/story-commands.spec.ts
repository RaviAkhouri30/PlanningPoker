import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { type Subscription, firstValueFrom } from 'rxjs';
import { FAKE_GUEST_UID } from '@core/backends/fake/fake-auth.service';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { LoggerService } from '@core/services/logger.service';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { StoryStatus } from '@shared/enums/story-status.enum';
import { USAGE_LIMITS } from '@shared/constants/usage-limits.constants';
import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { ToastService } from '@shared/services/toast.service';
import {
  participantFields,
  roomFields,
  seed,
  stored,
  testBackendProviders,
} from '@shared/testing/test-backend';
import { StoryTab } from '../models/i-room-state';
import { ROOM_MESSAGES } from '../models/room-messages.constants';
import { storyFields } from '../testing/room-fixtures';
import { RoomViewModel } from './room.view-model';

const ME = FAKE_GUEST_UID;

describe('StoryCommands', () => {
  let subscription: Subscription | undefined;
  let model: RoomViewModel;

  /** Opens room room-aaaaaaaaaaaa with two stories to estimate; by default no round is running. */
  async function start(room = roomFields({ moderatorUid: ME })): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        ...testBackendProviders(),
        provideRouter([]),
        { provide: APP_ORIGIN, useValue: 'https://planningpoker.test' },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ roomId: 'room-aaaaaaaaaaaa' }) } },
        },
        RoomViewModel,
      ],
    });
    vi.spyOn(TestBed.inject(LoggerService), 'error').mockImplementation(() => undefined);
    await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Alex Kim'));
    await seed({
      'rooms/room-aaaaaaaaaaaa': room,
      [`rooms/room-aaaaaaaaaaaa/participants/${ME}`]: participantFields({
        displayName: 'Alex Kim',
      }),
      'rooms/room-aaaaaaaaaaaa/stories/s1': storyFields(),
      'rooms/room-aaaaaaaaaaaa/stories/s2': storyFields({
        key: 'PAY-215',
        title: 'Refunds',
        order: 2,
      }),
    });
    model = TestBed.inject(RoomViewModel);
    subscription = model.init().subscribe();
  }

  function story(id: string): NonNullable<ReturnType<typeof model.upNext>> {
    return model.view().stories.find((item) => item.id === id)!;
  }

  afterEach(() => {
    subscription?.unsubscribe();
    vi.restoreAllMocks();
  });

  it('should add stories at the end of the list without starting a vote', async () => {
    await start();

    model.storyCommands.addStory({ text: '   ', description: '' });
    model.storyCommands.addStory({ text: 'PAY-300 Refunds', description: ' Card refunds only ' });

    await vi.waitFor(() => {
      expect(model.view().stories).toHaveLength(3);
    });
    expect(model.view().stories.at(2)).toMatchObject({
      key: 'PAY-300',
      description: 'Card refunds only',
      order: 3,
    });
    expect(model.activeStory()).toBeNull();
    expect(model.upNext()?.id).toBe('s1');
  });

  it('should start voting on the story up next, and do nothing while a round runs', async () => {
    await start();

    model.storyCommands.startVoting();
    model.storyCommands.startVoting();

    expect(model.view().room).toMatchObject({ activeStoryId: 's1', round: 2 });
  });

  it('should do nothing on Start voting when no story waits', async () => {
    await start();
    model.storyCommands.setStatus(story('s1'), StoryStatus.Dropped);
    model.storyCommands.setStatus(story('s2'), StoryStatus.Dropped);

    model.storyCommands.startVoting();

    expect(model.view().room).toMatchObject({ activeStoryId: null, round: 1 });
  });

  it('should stop voting: drop the round and put the story back to estimate', async () => {
    await start(roomFields({ moderatorUid: ME, activeStoryId: 's1' }));
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    model.commands.pick('5');

    model.storyCommands.stopVoting();

    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledWith(ROOM_MESSAGES.votingStopped, expect.anything());
    });
    expect(model.view().room).toMatchObject({ activeStoryId: null, round: 2, revealed: false });
    expect(model.view().myCard).toBeNull();
    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      status: 'pending',
    });
  });

  it('should do nothing on Stop voting when no round runs', async () => {
    await start();

    model.storyCommands.stopVoting();

    expect(model.view().room).toMatchObject({ round: 1 });
  });

  it('should vote on a picked story, and ignore picking the one on the table', async () => {
    await start();

    model.storyCommands.select(story('s2'));
    model.storyCommands.select(story('s2'));

    expect(model.view().room).toMatchObject({ activeStoryId: 's2', round: 2 });
  });

  it('should edit a story from its dialog, trimmed, and close the dialog', async () => {
    await start();
    model.storyCommands.edit(story('s1'));
    expect(model.view().editingStoryId).toBe('s1');

    model.storyCommands.saveStory({
      key: ' PAY-9 ',
      title: ' Save cards later ',
      description: ' ',
    });

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      key: 'PAY-9',
      title: 'Save cards later',
      description: '',
    });
    expect(model.view().editingStoryId).toBeNull();
  });

  it('should ignore a blank edit, or one with no story open', async () => {
    await start();
    model.storyCommands.edit(story('s1'));

    model.storyCommands.saveStory({ key: 'PAY-9', title: '  ', description: '' });
    model.storyCommands.saveStory({ key: 'PAY-9', title: 'Late', description: '' });

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      title: 'Save cards',
    });
  });

  it('should delete a story only once the moderator confirms', async () => {
    await start();
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    model.storyCommands.askToDelete(story('s2'));
    expect(model.view().deletingStoryId).toBe('s2');

    model.storyCommands.confirmDelete();

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s2')).resolves.toBeNull();
    expect(model.view().deletingStoryId).toBeNull();
    expect(show).toHaveBeenCalledWith('Story deleted: Refunds', expect.anything());
  });

  it('should keep the story when the delete is cancelled, or confirmed with none asked', async () => {
    await start();
    model.storyCommands.askToDelete(story('s2'));

    model.storyCommands.askToDelete(null);
    model.storyCommands.confirmDelete();

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s2')).resolves.not.toBeNull();
  });

  it('should set a status from the menu and close it', async () => {
    await start();
    model.storyCommands.toggleStatusMenu(story('s2'));
    expect(model.view().statusMenuStoryId).toBe('s2');

    model.storyCommands.setStatus(story('s2'), StoryStatus.Blocked);

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s2')).resolves.toMatchObject({
      status: 'blocked',
    });
    expect(model.view().statusMenuStoryId).toBeNull();
  });

  it('should skip writing a status the story already has', async () => {
    await start();
    const before = await stored('rooms/room-aaaaaaaaaaaa/stories/s2');

    model.storyCommands.setStatus(story('s2'), StoryStatus.Pending);

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s2')).resolves.toEqual(before);
  });

  it('should close the menu when its story is toggled again, or with null', async () => {
    await start();

    model.storyCommands.toggleStatusMenu(story('s1'));
    model.storyCommands.toggleStatusMenu(story('s1'));
    const afterSecondToggle = model.view().statusMenuStoryId;
    model.storyCommands.toggleStatusMenu(story('s2'));
    model.storyCommands.toggleStatusMenu(null);

    expect(afterSecondToggle).toBeNull();
    expect(model.view().statusMenuStoryId).toBeNull();
  });

  it('should keep the dialog and tab choices', async () => {
    await start();

    model.storyCommands.setAddStoryOpen(true);
    model.storyCommands.showTab(StoryTab.Done);

    expect(model.view()).toMatchObject({ addStoryOpen: true, storyTab: StoryTab.Done });
  });

  it('should confirm with a toast when a story is added from the closed dialog', async () => {
    await start();
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');

    model.storyCommands.addStory({ text: 'PAY-300 Refunds', description: '' });

    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledWith('Story added: Refunds', expect.anything());
    });
  });

  it('should refuse a story and say why when the room has as many as it can hold', async () => {
    await start();
    const stories = Object.fromEntries(
      Array.from({ length: USAGE_LIMITS.storiesPerRoom }, (_, index) => [
        `rooms/room-aaaaaaaaaaaa/stories/x${String(index)}`,
        storyFields({ key: `X-${String(index)}`, order: index + 3 }),
      ]),
    );
    await seed(stories);
    await vi.waitFor(() => {
      expect(model.view().stories.length).toBeGreaterThanOrEqual(USAGE_LIMITS.storiesPerRoom);
    });
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');

    model.storyCommands.addStory({ text: 'PAY-300 Refunds', description: '' });

    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledWith(USAGE_MESSAGES.storiesFull, expect.anything());
    });
    await expect(stored('rooms/room-aaaaaaaaaaaa/counters/stories')).resolves.toBeNull();
  });

  it('should leave the confirmation to the dialog when it stays open', async () => {
    await start();
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    model.storyCommands.setAddStoryOpen(true);

    model.storyCommands.addStory({ text: 'PAY-300 Refunds', description: '' });

    await vi.waitFor(() => {
      expect(model.view().stories).toHaveLength(3);
    });
    expect(show).not.toHaveBeenCalled();
  });
});
