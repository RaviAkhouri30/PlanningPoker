import { type Credential } from 'firebase-admin/app';
import { firstValueFrom, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { googleApiGet, measureUsage, seriesUrl, sumOfPoints } from './usage-meter.js';

const START = new Date('2026-12-15T08:00:00Z');
const END = new Date('2026-12-15T10:30:30Z');

describe('usage meter', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should add every point of every series', () => {
    const body = {
      timeSeries: [
        { points: [{ value: { int64Value: '5' } }, { value: { int64Value: '7' } }] },
        { points: [{ value: {} }] },
        {},
      ],
    };

    expect(sumOfPoints(body)).toBe(12);
    expect(sumOfPoints({})).toBe(0);
  });

  it('should ask for one sum over whole minutes that never reaches before the start', () => {
    const url = new URL(seriesUrl('p1', 'firestore.googleapis.com/x', START, END));

    expect(url.pathname).toBe('/v3/projects/p1/timeSeries');
    expect(url.searchParams.get('aggregation.alignmentPeriod')).toBe('9000s');
    expect(url.searchParams.get('filter')).toBe('metric.type = "firestore.googleapis.com/x"');
  });

  it('should ask for at least a minute right after midnight', () => {
    const url = new URL(seriesUrl('p1', 'm', START, new Date(START.getTime() + 10_000)));

    expect(url.searchParams.get('aggregation.alignmentPeriod')).toBe('60s');
  });

  it('should weigh each metric when measuring', async () => {
    const get = vi.fn(() => of({ timeSeries: [{ points: [{ value: { int64Value: '10' } }] }] }));

    // reads 10 + writes 10 × 4 + deletes 10 + requests 10
    await expect(firstValueFrom(measureUsage(get, 'p1', START, END))).resolves.toBe(70);
    expect(get).toHaveBeenCalledTimes(4);
  });

  it('should send the access token and read the answer', async () => {
    const credential: Credential = {
      getAccessToken: () => Promise.resolve({ access_token: 't0k', expires_in: 60 }),
    };
    const fetchMock = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ ok: 1 }), { status: 200 })),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(firstValueFrom(googleApiGet(credential)('https://x'))).resolves.toEqual({ ok: 1 });
    expect(fetchMock).toHaveBeenCalledWith('https://x', {
      headers: { Authorization: 'Bearer t0k' },
    });
  });

  it('should fail when the API refuses', async () => {
    const credential: Credential = {
      getAccessToken: () => Promise.resolve({ access_token: 't', expires_in: 60 }),
    };
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('no', { status: 403 })));

    await expect(firstValueFrom(googleApiGet(credential)('https://x'))).rejects.toThrow('403');
  });
});
