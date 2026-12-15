import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { seed, stored, testBackendProviders } from '@shared/testing/test-backend';
import { storyFields } from '../testing/room-fixtures';
import { StoriesService } from './stories.service';

describe('StoriesService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: testBackendProviders() });
  });

  it('should watch the stories in list order', async () => {
    await seed({
      'rooms/room-aaaaaaaaaaaa/stories/b': storyFields({ order: 2, title: 'Second' }),
      'rooms/room-aaaaaaaaaaaa/stories/a': storyFields({ order: 1, title: 'First' }),
    });

    const stories = await firstValueFrom(
      TestBed.inject(StoriesService).watchAll('room-aaaaaaaaaaaa'),
    );

    expect(stories.map((story) => story.title)).toEqual(['First', 'Second']);
  });

  it('should add a pending story without starting a vote', async () => {
    await seed({ 'rooms/room-aaaaaaaaaaaa': { round: 1, activeStoryId: null } });

    const id = await firstValueFrom(
      TestBed.inject(StoriesService).add(
        'room-aaaaaaaaaaaa',
        { key: 'PAY-214', title: 'Save cards', description: 'Visa and Mastercard' },
        4,
      ),
    );

    expect(id).toBe('aaaaaaaaaa');
    await expect(stored(`rooms/room-aaaaaaaaaaaa/stories/${id}`)).resolves.toMatchObject({
      key: 'PAY-214',
      title: 'Save cards',
      description: 'Visa and Mastercard',
      order: 4,
      status: 'pending',
      rounds: 0,
    });
    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toMatchObject({ activeStoryId: null });
  });

  it('should edit a story’s key, title and notes, keeping its status and estimate', async () => {
    await seed({
      'rooms/room-aaaaaaaaaaaa/stories/s1': storyFields({ status: 'done', estimate: '5' }),
    });

    await firstValueFrom(
      TestBed.inject(StoriesService).edit('room-aaaaaaaaaaaa', 's1', {
        key: 'PAY-215',
        title: 'Save cards for later',
        description: 'Visa only',
      }),
      { defaultValue: undefined },
    );

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      key: 'PAY-215',
      title: 'Save cards for later',
      description: 'Visa only',
      status: 'done',
      estimate: '5',
    });
  });
});
