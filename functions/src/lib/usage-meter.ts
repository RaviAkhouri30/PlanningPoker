import { type Credential, applicationDefault } from 'firebase-admin/app';
import { type Observable, defer, forkJoin, map, switchMap, throwError } from 'rxjs';
import { SECOND_MS } from './time.constants.js';
import { MIN_ALIGNMENT_SECONDS, USAGE_METRICS } from './usage.constants.js';

/** Reads a JSON document from a Google API as this function's service account. */
export type ApiGet = (url: string) => Observable<unknown>;

/** @returns An `ApiGet` signed in with the function's default credentials. */
export function googleApiGet(credential: Credential = applicationDefault()): ApiGet {
  return (url) =>
    defer(() => credential.getAccessToken()).pipe(
      // switchMap: one token, one request.
      switchMap((token) =>
        defer(() => fetch(url, { headers: { Authorization: `Bearer ${token.access_token}` } })),
      ),
      switchMap((response) =>
        response.ok
          ? defer((): Promise<unknown> => response.json())
          : throwError(() => new Error(`Monitoring answered ${String(response.status)}`)),
      ),
    );
}

/** @returns The sum of every point in a Monitoring `timeSeries.list` answer. */
export function sumOfPoints(body: unknown): number {
  const series = (body as { timeSeries?: { points?: { value?: { int64Value?: string } }[] }[] })
    .timeSeries;
  return (series ?? [])
    .flatMap((item) => item.points ?? [])
    .reduce((total, point) => total + Number(point.value?.int64Value ?? 0), 0);
}

/** @returns The Monitoring URL for the sum of one metric between `start` and `end`. */
export function seriesUrl(project: string, type: string, start: Date, end: Date): string {
  // One sum for the whole span: the alignment period ends at `end` and must not reach before
  // `start`, so it is the span rounded down to whole minutes.
  const span = Math.floor((end.getTime() - start.getTime()) / SECOND_MS / MIN_ALIGNMENT_SECONDS);
  const seconds = Math.max(span, 1) * MIN_ALIGNMENT_SECONDS;
  const query = new URLSearchParams({
    filter: `metric.type = "${type}"`,
    'interval.startTime': start.toISOString(),
    'interval.endTime': end.toISOString(),
    'aggregation.alignmentPeriod': `${String(seconds)}s`,
    'aggregation.perSeriesAligner': 'ALIGN_SUM',
    'aggregation.crossSeriesReducer': 'REDUCE_SUM',
  });
  return `https://monitoring.googleapis.com/v3/projects/${project}/timeSeries?${query.toString()}`;
}

/**
 * @param get Reads from the Monitoring API.
 * @param project The project to read.
 * @returns Firestore's use between `start` and `end` in units (`USAGE_METRICS`).
 */
export function measureUsage(
  get: ApiGet,
  project: string,
  start: Date,
  end: Date,
): Observable<number> {
  return forkJoin(
    USAGE_METRICS.map((metric) =>
      get(seriesUrl(project, metric.type, start, end)).pipe(
        map((body) => sumOfPoints(body) * metric.units),
      ),
    ),
  ).pipe(map((units) => units.reduce((total, value) => total + value, 0)));
}
