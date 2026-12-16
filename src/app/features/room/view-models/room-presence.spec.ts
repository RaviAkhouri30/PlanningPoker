import { TestBed } from '@angular/core/testing';
import { NavigationEnd, NavigationStart, Router, type Event as RouterEvent } from '@angular/router';
import { Subject, type Subscription, of, throwError } from 'rxjs';
import { CLOCK } from '@core/tokens/clock.token';
import { PAGE_HIDDEN } from '@core/tokens/page-hide.token';
import { PAGE_VISIBLE } from '@core/tokens/page-visible.token';
import { ParticipantsService } from '@shared/services/participants.service';
import { type IRoomState } from '../models/i-room-state';
import { aPerson, aState } from '../testing/room-fixtures';
import { RoomPresence } from './room-presence';

describe('RoomPresence', () => {
  let hidden: Subject<void>;
  let routerEvents: Subject<RouterEvent>;
  let changes: Subject<IRoomState>;
  let subscription: Subscription | undefined;
  const markLeft = vi.fn(() => of(undefined));
  const markBack = vi.fn(() => of(undefined));

  beforeEach(() => {
    hidden = new Subject<void>();
    routerEvents = new Subject<RouterEvent>();
    changes = new Subject<IRoomState>();
    markLeft.mockClear();
    markBack.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: PAGE_HIDDEN, useValue: hidden },
        // A hidden tab keeps the heartbeat quiet, so only the marks under test are written.
        { provide: PAGE_VISIBLE, useValue: of(false) },
        { provide: CLOCK, useValue: { now: () => 0 } },
        { provide: Router, useValue: { events: routerEvents } },
        { provide: ParticipantsService, useValue: { markLeft, markBack, heartbeat: vi.fn() } },
      ],
    });
    const presence = TestBed.runInInjectionContext(() => new RoomPresence('r1'));
    subscription = presence.keep('u1', changes).subscribe();
  });

  afterEach(() => {
    subscription?.unsubscribe();
  });

  it('should mark the seat gone when the page goes away', () => {
    hidden.next();

    expect(markLeft).toHaveBeenCalledWith('r1', 'u1');
  });

  it('should mark the seat gone when the app starts navigating off the room', () => {
    routerEvents.next(new NavigationEnd(1, '/r/x', '/r/x'));
    routerEvents.next(new NavigationStart(2, '/'));

    expect(markLeft).toHaveBeenCalledTimes(1);
  });

  it('should clear the mark once when its own seat is seen marked gone', () => {
    const gone = aState({ people: [aPerson('u1', { leftAt: 5 })] });

    changes.next(aState({ people: [aPerson('u1')] }));
    changes.next(gone);
    changes.next(gone);

    expect(markBack).toHaveBeenCalledTimes(1);
    expect(markBack).toHaveBeenCalledWith('r1', 'u1');
  });

  it('should keep watching when a presence write fails', () => {
    markLeft.mockReturnValueOnce(throwError(() => new Error('offline')));

    hidden.next();
    hidden.next();

    expect(markLeft).toHaveBeenCalledTimes(2);
  });
});
