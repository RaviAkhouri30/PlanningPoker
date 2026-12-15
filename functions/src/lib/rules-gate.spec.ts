import { type SecurityRules } from 'firebase-admin/security-rules';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { PAUSED_RULES } from './paused-rules.js';
import { FirebaseRulesGate } from './rules-gate.js';

const releaseFromSource = vi.fn(() => Promise.resolve({}));
const releaseByName = vi.fn(() => Promise.resolve());

function rules(content: string): SecurityRules {
  return {
    getFirestoreRuleset: () =>
      Promise.resolve({ name: 'rulesets/abc', source: [{ name: 'firestore.rules', content }] }),
    releaseFirestoreRulesetFromSource: releaseFromSource,
    releaseFirestoreRuleset: releaseByName,
  } as unknown as SecurityRules;
}

describe('FirebaseRulesGate', () => {
  it('should tell the paused rules from the real ones', async () => {
    await expect(firstValueFrom(new FirebaseRulesGate(rules('real')).live())).resolves.toEqual({
      name: 'rulesets/abc',
      paused: false,
    });
    await expect(
      firstValueFrom(new FirebaseRulesGate(rules(PAUSED_RULES)).live()),
    ).resolves.toMatchObject({ paused: true });
  });

  it('should release the paused rules, and bring a saved ruleset back', async () => {
    const gate = new FirebaseRulesGate(rules('real'));

    await firstValueFrom(gate.pause());
    await firstValueFrom(gate.reopen('rulesets/abc'), { defaultValue: undefined });

    expect(releaseFromSource).toHaveBeenCalledWith(PAUSED_RULES);
    expect(releaseByName).toHaveBeenCalledWith('rulesets/abc');
  });
});
