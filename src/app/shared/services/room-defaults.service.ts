import { Service, inject } from '@angular/core';
import { IPreferenceStore } from '@core/interfaces/i-preference-store';
import { ROOM_DEFAULTS_STORAGE_KEY } from '@shared/constants/local-data.constants';
import { type IRoomDefaults } from '@shared/interfaces/i-room-defaults';
import { parseRoomDefaults } from '@shared/utils/local-data.util';

/**
 * The moderator's room settings (deck, auto-reveal, auto-start, join role, countdown and its lock,
 * changing votes after the flip, and whether they vote too), remembered in this browser whenever
 * they change one, so their next room starts the same way.
 * Guests have no account (ADR-0007), so this browser is the only place they live.
 */
@Service()
export class RoomDefaultsService {
  private readonly preferences = inject(IPreferenceStore);

  /** @returns The settings a new room starts with. */
  public read(): IRoomDefaults {
    return parseRoomDefaults(this.preferences.read(ROOM_DEFAULTS_STORAGE_KEY));
  }

  /** Remembers `change` on top of what is saved. */
  public remember(change: Partial<IRoomDefaults>): void {
    const next: IRoomDefaults = { ...this.read(), ...change };
    this.preferences.write(ROOM_DEFAULTS_STORAGE_KEY, JSON.stringify(next));
  }
}
