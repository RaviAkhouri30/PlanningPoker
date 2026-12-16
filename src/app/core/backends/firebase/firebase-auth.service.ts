import { inject } from '@angular/core';
import {
  type Observable,
  catchError,
  of,
  shareReplay,
  switchMap,
  throwError,
  EMPTY,
  ignoreElements,
} from 'rxjs';
import { AuthErrorKind } from '@core/enums/auth-error-kind.enum';
import { AuthError, IAuthService, type IAuthUser } from '@core/interfaces/i-auth-service';
import { APP_ENVIRONMENT } from '@core/tokens/app-environment.token';
import { FIREBASE_CONFIG } from '@core/tokens/firebase-config.token';
import { toAuthError } from './auth-error.mapper';
import { AUTH_GATEWAY_LOADER } from './auth-gateway-loader.token';
import { type IAuthGateway } from './i-auth-gateway';

/**
 * Firebase Authentication adapter (ADR-0007). The SDK loads on first use (`AUTH_GATEWAY_LOADER`);
 * failures become `AuthError`s, so no Firebase type or code reaches the app.
 */
export class FirebaseAuthService extends IAuthService {
  public readonly user$: Observable<IAuthUser | null>;

  private readonly gateway$: Observable<IAuthGateway> | null;

  public constructor() {
    super();
    const config = inject(FIREBASE_CONFIG);
    const load = inject(AUTH_GATEWAY_LOADER);
    // shareReplay: the chunk loads and the SDK initialises once; a failed load isn't cached.
    this.gateway$ =
      config === null
        ? null
        : load(config, inject(APP_ENVIRONMENT).authEmulator).pipe(
            shareReplay({ bufferSize: 1, refCount: false }),
          );
    // refCount: the auth-state listener lives only while someone is subscribed.
    this.user$ =
      this.gateway$ === null
        ? of(null)
        : this.gateway$.pipe(
            switchMap((gateway) => gateway.user$),
            shareReplay({ bufferSize: 1, refCount: true }),
          );
  }

  public signInAsGuest(displayName: string): Observable<IAuthUser> {
    if (this.gateway$ === null) {
      return throwError(() => new AuthError(AuthErrorKind.Unavailable));
    }
    return this.gateway$.pipe(
      // gateway$ emits exactly once, so no flattening strategy can drop or reorder anything.
      switchMap((gateway) => gateway.signInAsGuest(displayName)),
      catchError((error: unknown) => throwError(() => toAuthError(error))),
    );
  }

  public prepare(): Observable<void> {
    if (this.gateway$ === null) {
      return EMPTY;
    }
    // Loading the gateway once (gateway$ is shared and kept) initialises the app and App Check,
    // which fetches its reCAPTCHA token at once: the slow part of a first sign-in. A failure
    // here is left for signInAsGuest to report, and a failed load is retried there.
    return this.gateway$.pipe(
      ignoreElements(),
      catchError(() => EMPTY),
    );
  }
}
