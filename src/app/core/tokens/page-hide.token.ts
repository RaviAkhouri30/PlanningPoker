import { DOCUMENT } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';
import { NEVER, type Observable, fromEvent, map } from 'rxjs';

/** The event a page gets as it goes away: closed, reloaded, left, or put in the back/forward cache. */
const PAGE_HIDE = 'pagehide';

/**
 * Emits as this page goes away. Unlike `beforeunload` it also fires on phones and for the
 * back/forward cache. Override in tests with `{ provide: PAGE_HIDDEN, useValue: subject }`.
 */
export const PAGE_HIDDEN = new InjectionToken<Observable<void>>('PAGE_HIDDEN', {
  providedIn: 'root',
  factory: () => {
    const window = inject(DOCUMENT).defaultView;
    return window === null ? NEVER : fromEvent(window, PAGE_HIDE).pipe(map((): void => undefined));
  },
});
