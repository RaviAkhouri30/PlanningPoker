import { type SecurityRules } from 'firebase-admin/security-rules';
import { type Observable, defer, map } from 'rxjs';
import { PAUSED_RULES } from './paused-rules.js';

/** The Firestore rules now in force. */
export interface ILiveRules {
  /** The ruleset's name, to bring it back after a pause. */
  readonly name: string;
  readonly paused: boolean;
}

/** Releases Firestore rulesets: the paused ones, or the saved real ones. */
export interface IRulesGate {
  live(): Observable<ILiveRules>;
  pause(): Observable<unknown>;
  reopen(name: string): Observable<unknown>;
}

/** `IRulesGate` on the Firebase Rules API (needs the Firebase Rules Admin role). */
export class FirebaseRulesGate implements IRulesGate {
  public constructor(private readonly rules: SecurityRules) {}

  public live(): Observable<ILiveRules> {
    return defer(() => this.rules.getFirestoreRuleset()).pipe(
      map((ruleset) => ({
        name: ruleset.name,
        paused: ruleset.source.some((file) => file.content === PAUSED_RULES),
      })),
    );
  }

  public pause(): Observable<unknown> {
    return defer(() => this.rules.releaseFirestoreRulesetFromSource(PAUSED_RULES));
  }

  public reopen(name: string): Observable<unknown> {
    return defer(() => this.rules.releaseFirestoreRuleset(name));
  }
}
