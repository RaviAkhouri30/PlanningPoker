import { TestBed } from '@angular/core/testing';
import { NEVER, type Observable, type Subscription, of, throwError } from 'rxjs';
import { type MockInstance } from 'vitest';
import { type FakeFileSaver } from '@core/backends/fake/fake-file-saver';
import { IFileSaver } from '@core/interfaces/i-file-saver';
import { LoggerService } from '@core/services/logger.service';
import { CLOCK } from '@core/tokens/clock.token';
import { BACKUP_MESSAGES } from '@shared/constants/backup-messages.constants';
import { Animal } from '@shared/enums/animal.enum';
import { RoomRole } from '@shared/enums/room-role.enum';
import { LocalProfileService } from '@shared/services/local-profile.service';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { RoomBackupService } from '@shared/services/room-backup.service';
import { ToastService } from '@shared/services/toast.service';
import { refused, roomFields, seed, testBackendProviders } from '@shared/testing/test-backend';
import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { MY_ROOMS_MESSAGES, REMOVAL_MESSAGES } from '../models/my-rooms-messages.constants';
import { RoomRemoval } from '../models/room-removal.enum';
import { RoomRemovalService } from '../services/room-removal.service';
import { MyRoomsViewModel } from './my-rooms.view-model';

describe('MyRoomsViewModel', () => {
  const day = 24 * 60 * 60 * 1000;
  const now = 10 * day;

  function start(): MyRoomsViewModel {
    TestBed.configureTestingModule({
      providers: [
        ...testBackendProviders(),
        MyRoomsViewModel,
        { provide: CLOCK, useValue: { now: () => now } },
      ],
    });
    return TestBed.inject(MyRoomsViewModel);
  }

  it('should show each saved room as a card when the browser has rooms', () => {
    const model = start();
    TestBed.inject(MyRoomsService).remember({
      id: 'room-aaaaaaaaaaaa',
      name: '',
      code: 'X7K2-92',
      role: RoomRole.Moderator,
      lastVisit: now - day,
    });

    expect(model.cards()).toEqual([
      {
        id: 'room-aaaaaaaaaaaa',
        name: MY_ROOMS_MESSAGES.untitled,
        code: 'X7K2-92',
        isModerator: true,
        roleLabel: 'Moderator',
        visitLabel: 'Opened yesterday',
        retired: false,
        open: ['/', 'r', 'room-aaaaaaaaaaaa'],
      },
    ]);
  });

  it('should mark a room from before 1.14.2 as retired, with nothing to open', () => {
    const model = start();
    TestBed.inject(MyRoomsService).remember({
      id: 'sprint-42-x7k2qp',
      name: 'Sprint 42',
      code: 'X7K2-92',
      role: RoomRole.Player,
      lastVisit: now - day,
    });

    expect(model.cards().at(0)).toMatchObject({
      retired: true,
      visitLabel: MY_ROOMS_MESSAGES.retired,
    });
  });

  it('should greet the guest by first name when this browser knows it', () => {
    const model = start();
    expect(model.title()).toBe(MY_ROOMS_MESSAGES.title);

    TestBed.inject(LocalProfileService).save({ name: 'Maya Chen', avatar: Animal.Owl });

    expect(model.title()).toBe('Welcome back, Maya');
  });

  function rememberSprint(): void {
    TestBed.inject(MyRoomsService).remember({
      id: 'room-aaaaaaaaaaaa',
      name: 'Sprint',
      code: '',
      role: RoomRole.Player,
      lastVisit: now,
    });
  }

  it('should ask first and keep the room when Forget is pressed', () => {
    const model = start();
    rememberSprint();

    model.askToForget('room-aaaaaaaaaaaa');

    expect(model.forgetting()?.id).toBe('room-aaaaaaaaaaaa');
    expect(model.cards()).toHaveLength(1);
  });

  describe('once confirmed', () => {
    let subscription: Subscription;

    /** Confirms forgetting the room, with the removal ending as `result$` does. */
    function confirm(result$: Observable<RoomRemoval>): {
      model: MyRoomsViewModel;
      show: MockInstance<ToastService['show']>;
    } {
      const model = start();
      vi.spyOn(TestBed.inject(LoggerService), 'error').mockImplementation(() => undefined);
      vi.spyOn(TestBed.inject(RoomRemovalService), 'remove').mockReturnValue(result$);
      const show = vi.spyOn(TestBed.inject(ToastService), 'show');
      subscription = model.init().subscribe();
      rememberSprint();
      model.askToForget('room-aaaaaaaaaaaa');
      model.confirmForget();
      return { model, show };
    }

    afterEach(() => {
      subscription.unsubscribe();
      vi.restoreAllMocks();
    });

    it.each([RoomRemoval.Deleted, RoomRemoval.Left, RoomRemoval.Gone])(
      'should drop the room and say what happened when it is %s',
      (removal) => {
        const { model, show } = confirm(of(removal));

        expect(model.cards()).toEqual([]);
        expect(model.forgetting()).toBeNull();
        expect(model.removing()).toBe(false);
        expect(show).toHaveBeenCalledWith(REMOVAL_MESSAGES.get(removal), expect.anything());
      },
    );

    it('should say the data was not deleted when this browser lost its sign-in', () => {
      const { model, show } = confirm(of(RoomRemoval.NotSignedIn));

      expect(model.cards()).toEqual([]);
      expect(model.notDeleted()).toBe('Sprint');
      expect(show).not.toHaveBeenCalled();
    });

    it('should keep the room on the list until the server has confirmed', () => {
      const { model } = confirm(NEVER);

      expect(model.cards()).toHaveLength(1);
      expect(model.removing()).toBe(true);
    });

    it('should keep the room and say so when it could not be deleted', () => {
      const { model, show } = confirm(throwError(() => new Error('offline')));

      expect(model.cards()).toHaveLength(1);
      expect(show).toHaveBeenCalledWith(MY_ROOMS_MESSAGES.forgetFailed, expect.anything());
    });

    it('should say the app is paused when the delete is refused', () => {
      const { show } = confirm(throwError(() => refused()));

      expect(show).toHaveBeenCalledWith(USAGE_MESSAGES.pausedShort, expect.anything());
    });
  });

  it('should keep the room when the guest backs out of the forget', () => {
    const model = start();
    rememberSprint();
    model.askToForget('room-aaaaaaaaaaaa');

    model.keepRoom();

    expect(model.forgetting()).toBeNull();
    expect(model.cards()).toHaveLength(1);
  });

  it('should do nothing when a forget is confirmed with none asked', () => {
    const model = start();
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    rememberSprint();

    model.confirmForget();

    expect(model.cards()).toHaveLength(1);
    expect(show).not.toHaveBeenCalled();
  });

  describe('backups', () => {
    let subscription: Subscription | undefined;

    function remember(id: string): void {
      TestBed.inject(MyRoomsService).remember({
        id,
        name: id,
        code: '',
        role: RoomRole.Player,
        lastVisit: now,
      });
    }

    async function startWithRooms(): Promise<MyRoomsViewModel> {
      const model = start();
      vi.spyOn(TestBed.inject(LoggerService), 'error').mockImplementation(() => undefined);
      await seed({
        'rooms/room-aaaaaaaaaaaa': roomFields(),
        'rooms/room-bbbbbbbbbbbb': roomFields(),
      });
      remember('room-aaaaaaaaaaaa');
      remember('room-bbbbbbbbbbbb');
      subscription = model.init().subscribe();
      return model;
    }

    afterEach(() => {
      subscription?.unsubscribe();
      vi.restoreAllMocks();
    });

    it('should save one room and name the file when a room is backed up', async () => {
      const model = await startWithRooms();
      const show = vi.spyOn(TestBed.inject(ToastService), 'show');

      model.backUp('room-aaaaaaaaaaaa');

      await vi.waitFor(() => {
        expect(show).toHaveBeenCalledWith(
          expect.stringContaining('planning-poker-room-aaaaaaaaaaaa-'),
          expect.anything(),
        );
      });
      expect(model.backingUp()).toBe(false);
    });

    it('should save every room in one file when all are backed up', async () => {
      const model = await startWithRooms();

      model.backUpAll();

      await vi.waitFor(() => {
        expect((TestBed.inject(IFileSaver) as FakeFileSaver).saved.at(0)?.name).toContain(
          'planning-poker-rooms-',
        );
      });
    });

    it('should leave retired rooms out of a backup of all rooms', async () => {
      const model = await startWithRooms();
      remember('sprint-42-x7k2qp');
      const download = vi.spyOn(TestBed.inject(RoomBackupService), 'download');

      model.backUpAll();

      expect(
        [...(download.mock.calls.at(0)?.at(0) ?? [])].sort((a, b) => a.localeCompare(b)),
      ).toEqual(['room-aaaaaaaaaaaa', 'room-bbbbbbbbbbbb']);
    });

    it('should say the backup failed when no room can be read', async () => {
      const model = await startWithRooms();
      const show = vi.spyOn(TestBed.inject(ToastService), 'show');
      vi.spyOn(TestBed.inject(RoomBackupService), 'download').mockReturnValue(
        throwError(() => new Error('denied')),
      );

      model.backUpAll();

      expect(show).toHaveBeenCalledWith(BACKUP_MESSAGES.failed, expect.anything());
      expect(model.backingUp()).toBe(false);
    });

    it('should count the rooms in words when there is one or several', () => {
      const model = start();
      remember('room-aaaaaaaaaaaa');
      expect(model.countLabel()).toBe(MY_ROOMS_MESSAGES.oneRoom);

      remember('room-bbbbbbbbbbbb');

      expect(model.countLabel()).toBe(MY_ROOMS_MESSAGES.manyRooms);
    });
  });
});
