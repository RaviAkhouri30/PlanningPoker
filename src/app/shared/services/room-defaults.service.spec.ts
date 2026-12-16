import { TestBed } from '@angular/core/testing';
import { FakePreferenceStore } from '@core/backends/fake/fake-preference-store';
import { IPreferenceStore } from '@core/interfaces/i-preference-store';
import { ROOM_DEFAULTS_STORAGE_KEY } from '@shared/constants/local-data.constants';
import { FIRST_ROOM_DEFAULTS } from '@shared/constants/room-defaults.constants';
import { DeckType } from '@shared/enums/deck-type.enum';
import { parseRoomDefaults } from '@shared/utils/local-data.util';
import { RoomDefaultsService } from './room-defaults.service';

describe('RoomDefaultsService', () => {
  let preferences: FakePreferenceStore;

  function create(saved: string | null = null): RoomDefaultsService {
    preferences = new FakePreferenceStore();
    if (saved !== null) {
      preferences.write(ROOM_DEFAULTS_STORAGE_KEY, saved);
    }
    TestBed.configureTestingModule({
      providers: [{ provide: IPreferenceStore, useValue: preferences }],
    });
    return TestBed.inject(RoomDefaultsService);
  }

  it('should start with the lock and auto-start off when this browser has nothing saved', () => {
    expect(create().read()).toEqual(FIRST_ROOM_DEFAULTS);
    expect(FIRST_ROOM_DEFAULTS).toMatchObject({ lockOnTimeUp: false, autoStartNext: false });
  });

  it('should read every saved setting when they are valid', () => {
    const saved = {
      deck: DeckType.TShirt,
      autoReveal: false,
      autoStartNext: true,
      spectatorsByDefault: true,
      timerSeconds: 120,
      lockOnTimeUp: true,
      changeAfterFlip: false,
      moderatorVotes: true,
    };

    expect(create(JSON.stringify(saved)).read()).toEqual(saved);
  });

  it('should fall back setting by setting when what is saved is unreadable', () => {
    const saved = '{"deck":"tarot","autoReveal":"yes","timerSeconds":5,"lockOnTimeUp":true}';

    expect(create(saved).read()).toEqual({ ...FIRST_ROOM_DEFAULTS, lockOnTimeUp: true });
  });

  it('should use the first room’s settings when what is saved is not a settings object', () => {
    expect(parseRoomDefaults('not json')).toEqual(FIRST_ROOM_DEFAULTS);
    expect(parseRoomDefaults('[1]')).toEqual(FIRST_ROOM_DEFAULTS);
    expect(parseRoomDefaults('{"timerSeconds":90.5}').timerSeconds).toBe(60);
  });

  it('should remember a change on top of what is saved', () => {
    const defaults = create('{"timerSeconds":90}');

    defaults.remember({ lockOnTimeUp: true });

    expect(defaults.read()).toEqual({
      ...FIRST_ROOM_DEFAULTS,
      timerSeconds: 90,
      lockOnTimeUp: true,
    });
  });
});
