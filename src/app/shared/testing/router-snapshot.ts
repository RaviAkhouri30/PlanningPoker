import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  type Params,
  Router,
  type RouterStateSnapshot,
} from '@angular/router';

/** The route and router state a guard is called with. */
export interface IRouterSnapshot {
  readonly route: ActivatedRouteSnapshot;
  readonly state: RouterStateSnapshot;
}

/**
 * The router's own snapshot of where it is, its root route carrying `params`: real instances, so a
 * spec calls a functional guard without casting object literals to the router's classes. Set the
 * params before the guard first reads `paramMap`, which the router caches.
 * @param params The route's parameters, e.g. `{ roomId: 'room-aaaaaaaaaaaa' }`.
 */
export function routerSnapshot(params: Params = {}): IRouterSnapshot {
  const state = TestBed.inject(Router).routerState.snapshot;
  state.root.params = params;
  return { route: state.root, state };
}
