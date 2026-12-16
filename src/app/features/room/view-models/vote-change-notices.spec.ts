import { TestBed } from '@angular/core/testing';
import { type IToastMessage } from '@shared/interfaces/i-toast';
import { ToastService } from '@shared/services/toast.service';
import { aPerson, aRoom } from '../testing/room-fixtures';
import { VoteChangeNotices } from './vote-change-notices';

describe('VoteChangeNotices', () => {
  const PEOPLE = [aPerson('mod'), aPerson('leo', { displayName: 'Leo Park' }), aPerson('sam')];
  const FLIPPED = aRoom({ round: 2, revealed: true });
  let shown: string[];

  function create(): VoteChangeNotices {
    shown = [];
    TestBed.configureTestingModule({});
    TestBed.inject(ToastService).messages$.subscribe((message: IToastMessage) => {
      shown.push(message.text);
    });
    return TestBed.runInInjectionContext(() => new VoteChangeNotices());
  }

  function flipped(votes: Record<string, string>): ReadonlyMap<string, string> {
    return new Map(Object.entries(votes));
  }

  it('should announce nobody when the cards first turn over', () => {
    const notices = create();
    notices.see(aRoom({ round: 2 }), new Map(), PEOPLE, 'mod');

    notices.see(FLIPPED, flipped({ leo: '3', sam: '5' }), PEOPLE, 'mod');

    expect(shown).toEqual([]);
  });

  it('should tell the moderator who changed which card when a vote changes after the flip', () => {
    const notices = create();
    notices.see(FLIPPED, flipped({ leo: '3', sam: '5' }), PEOPLE, 'mod');

    notices.see(FLIPPED, flipped({ leo: '5', sam: '5' }), PEOPLE, 'mod');

    expect(shown).toEqual(['Leo changed 3 → 5']);
  });

  it('should announce changes that land together in one message', () => {
    const notices = create();
    notices.see(FLIPPED, flipped({ leo: '3', sam: '8' }), PEOPLE, 'mod');

    notices.see(FLIPPED, flipped({ leo: '5', sam: '5' }), PEOPLE, 'mod');

    expect(shown).toEqual(['Leo changed 3 → 5, sam changed 8 → 5']);
  });

  it('should stay quiet when the page is not the moderator', () => {
    const notices = create();
    notices.see(FLIPPED, flipped({ leo: '3' }), PEOPLE, 'sam');

    notices.see(FLIPPED, flipped({ leo: '5' }), PEOPLE, 'sam');

    expect(shown).toEqual([]);
  });

  it('should stay quiet when the change is mine, new or from someone who left', () => {
    const notices = create();
    notices.see(FLIPPED, flipped({ mod: '3', gone: '3' }), PEOPLE, 'mod');

    notices.see(FLIPPED, flipped({ mod: '5', gone: '5', leo: '8' }), PEOPLE, 'mod');

    expect(shown).toEqual([]);
  });

  it('should start again when a new round begins', () => {
    const notices = create();
    notices.see(FLIPPED, flipped({ leo: '3' }), PEOPLE, 'mod');

    notices.see(aRoom({ round: 3, revealed: true }), flipped({ leo: '5' }), PEOPLE, 'mod');

    expect(shown).toEqual([]);
  });

  it('should forget the cards when the room is gone', () => {
    const notices = create();
    notices.see(FLIPPED, flipped({ leo: '3' }), PEOPLE, 'mod');
    notices.see(null, new Map(), [], 'mod');

    notices.see(FLIPPED, flipped({ leo: '5' }), PEOPLE, 'mod');

    expect(shown).toEqual([]);
  });
});
