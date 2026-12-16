import { Animal } from '@shared/enums/animal.enum';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ParticipantRole } from '@shared/enums/participant-role.enum';
import {
  TEST_NOW,
  participantFields,
  seed,
  stored,
  testBackendProviders,
} from '@shared/testing/test-backend';
import { ParticipantsService } from './participants.service';

describe('ParticipantsService', () => {
  const profile = {
    displayName: 'Maya',
    colour: 1,
    role: ParticipantRole.Spectator,
    avatar: Animal.Owl,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: testBackendProviders() });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should list everyone in join order', async () => {
    await seed({
      'rooms/r1/participants/b': participantFields({ displayName: 'B', joinedAt: 2 }),
      'rooms/r1/participants/a': participantFields({ displayName: 'A', joinedAt: 1 }),
    });

    const everyone = await firstValueFrom(TestBed.inject(ParticipantsService).watchAll('r1'));

    expect(everyone.map((person) => person.displayName)).toEqual(['A', 'B']);
  });

  it('should take a new seat when joining for the first time', async () => {
    const participants = TestBed.inject(ParticipantsService);

    await firstValueFrom(participants.join('r1', 'u1', profile), { defaultValue: undefined });

    await expect(firstValueFrom(participants.watchOne('r1', 'u1'))).resolves.toMatchObject({
      displayName: 'Maya',
      role: ParticipantRole.Spectator,
      avatar: Animal.Owl,
    });
    // No change stamp on a new seat: the first vote may follow at once.
    await expect(stored('rooms/r1/participants/u1')).resolves.not.toHaveProperty('changedAt');
  });

  it('should count the new seat in the people counter when joining for the first time', async () => {
    await firstValueFrom(TestBed.inject(ParticipantsService).join('r1', 'u1', profile), {
      defaultValue: undefined,
    });

    await expect(stored('rooms/r1/counters/people')).resolves.toEqual({
      count: 1,
      last: 'u1',
      at: TEST_NOW,
    });
  });

  it('should keep the join time and the count when rejoining', async () => {
    await seed({
      'rooms/r1/participants/u1': participantFields({ joinedAt: 5 }),
      'rooms/r1/counters/people': { count: 1, last: 'u1', at: 5 },
    });

    await firstValueFrom(TestBed.inject(ParticipantsService).join('r1', 'u1', profile), {
      defaultValue: undefined,
    });

    await expect(stored('rooms/r1/participants/u1')).resolves.toMatchObject({
      displayName: 'Maya',
      joinedAt: 5,
      changedAt: TEST_NOW,
    });
    await expect(stored('rooms/r1/counters/people')).resolves.toMatchObject({ count: 1 });
  });

  it('should free the seat and count it out when leaving', async () => {
    await seed({
      'rooms/r1/participants/u1': participantFields(),
      'rooms/r1/counters/people': { count: 2, last: 'u2', at: 5 },
    });

    await firstValueFrom(TestBed.inject(ParticipantsService).leave('r1', 'u1'), {
      defaultValue: undefined,
    });

    await expect(stored('rooms/r1/participants/u1')).resolves.toBeNull();
    await expect(stored('rooms/r1/counters/people')).resolves.toMatchObject({
      count: 1,
      last: 'u1',
    });
  });

  it('should leave the count alone when there was no seat to free', async () => {
    await seed({ 'rooms/r1/counters/people': { count: 2, last: 'u2', at: 5 } });

    await firstValueFrom(TestBed.inject(ParticipantsService).leave('r1', 'u1', false), {
      defaultValue: undefined,
    });

    await expect(stored('rooms/r1/counters/people')).resolves.toMatchObject({ count: 2 });
  });

  it('should emit null for someone not in the room', async () => {
    await expect(
      firstValueFrom(TestBed.inject(ParticipantsService).watchOne('r1', 'x')),
    ).resolves.toBeNull();
  });

  it('should stamp the time when a heartbeat is sent', async () => {
    await seed({ 'rooms/r1/participants/u1': participantFields({ lastSeenAt: 1 }) });

    await firstValueFrom(TestBed.inject(ParticipantsService).heartbeat('r1', 'u1'), {
      defaultValue: undefined,
    });

    const seat = await stored('rooms/r1/participants/u1');
    expect(seat).toMatchObject({ lastSeenAt: TEST_NOW });
    // Presence is not a change: it keeps its own 20-second rule and leaves the 1 s limit alone.
    expect(seat).not.toHaveProperty('changedAt', TEST_NOW);
  });

  it('should stamp the seat gone when someone leaves the page', async () => {
    await seed({ 'rooms/r1/participants/u1': participantFields() });

    await firstValueFrom(TestBed.inject(ParticipantsService).markLeft('r1', 'u1'), {
      defaultValue: undefined,
    });

    await expect(stored('rooms/r1/participants/u1')).resolves.toMatchObject({ leftAt: TEST_NOW });
  });

  it('should clear the gone stamp when someone is back', async () => {
    await seed({ 'rooms/r1/participants/u1': participantFields({ leftAt: 1 }) });

    await firstValueFrom(TestBed.inject(ParticipantsService).markBack('r1', 'u1'), {
      defaultValue: undefined,
    });

    await expect(stored('rooms/r1/participants/u1')).resolves.toMatchObject({ leftAt: null });
  });

  it('should change the role on the seat when someone switches to facilitating', async () => {
    await seed({ 'rooms/r1/participants/u1': participantFields({ role: 'player' }) });

    await firstValueFrom(
      TestBed.inject(ParticipantsService).setRole('r1', 'u1', ParticipantRole.Spectator),
      { defaultValue: undefined },
    );

    await expect(stored('rooms/r1/participants/u1')).resolves.toMatchObject({
      role: 'spectator',
      changedAt: TEST_NOW,
    });
  });
});
