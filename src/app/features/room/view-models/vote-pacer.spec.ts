import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom, of, throwError } from 'rxjs';
import { CLOCK } from '@core/tokens/clock.token';
import { VOTE_GAP_MS } from '@shared/constants/room.constants';
import { VotePacer } from './vote-pacer';

describe('VotePacer', () => {
  let now: number;
  let pacer: VotePacer;

  beforeEach(() => {
    vi.useFakeTimers();
    now = 1_000_000;
    TestBed.configureTestingModule({
      providers: [{ provide: CLOCK, useValue: { now: () => now } }],
    });
    pacer = TestBed.runInInjectionContext(() => new VotePacer());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** A write that records when it started, by the test's clock. */
  function write(started: number[]): () => Observable<string> {
    return () =>
      new Observable<string>((subscriber) => {
        started.push(now);
        subscriber.next('ok');
        subscriber.complete();
      });
  }

  it('should send the first write at once', async () => {
    const started: number[] = [];

    await expect(firstValueFrom(pacer.pace(write(started)))).resolves.toBe('ok');

    expect(started).toEqual([1_000_000]);
  });

  it('should hold the next write until the gap after the last one has passed', async () => {
    const started: number[] = [];
    await firstValueFrom(pacer.pace(write(started)));
    now += 300;

    const second = firstValueFrom(pacer.pace(write(started)));
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS - 301);
    expect(started).toHaveLength(1);
    now += VOTE_GAP_MS - 300;
    await vi.advanceTimersByTimeAsync(1);

    await expect(second).resolves.toBe('ok');
    expect(started).toHaveLength(2);
  });

  it('should not wait when the gap has already passed', async () => {
    const started: number[] = [];
    await firstValueFrom(pacer.pace(write(started)));
    now += VOTE_GAP_MS;

    await expect(firstValueFrom(pacer.pace(() => of('later')))).resolves.toBe('later');
  });

  it('should count a failed write as the last one', async () => {
    await expect(
      firstValueFrom(pacer.pace(() => throwError(() => new Error('offline')))),
    ).rejects.toThrow('offline');
    const started: number[] = [];

    const next = firstValueFrom(pacer.pace(write(started)));
    expect(started).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);

    await expect(next).resolves.toBe('ok');
  });
});
