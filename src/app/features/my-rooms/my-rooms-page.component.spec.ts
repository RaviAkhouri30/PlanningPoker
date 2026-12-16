import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { CONTACT_EMAIL } from '@shared/constants/legal.constants';
import { RoomRole } from '@shared/enums/room-role.enum';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { testBackendProviders } from '@shared/testing/test-backend';
import MyRoomsPageComponent from './my-rooms-page.component';

describe('MyRoomsPageComponent', () => {
  let fixture: ComponentFixture<MyRoomsPageComponent>;

  function render(withRoom: boolean): HTMLElement {
    TestBed.configureTestingModule({ providers: [...testBackendProviders(), provideRouter([])] });
    if (withRoom) {
      TestBed.inject(MyRoomsService).remember({
        id: 'room-aaaaaaaaaaaa',
        name: 'Sprint 42',
        code: 'X7K2-92',
        role: RoomRole.Player,
        lastVisit: 1,
      });
    }
    fixture = TestBed.createComponent(MyRoomsPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should list the rooms with the browser data warning when there are some', () => {
    const page = render(true);

    expect(page.querySelector('h1')?.textContent).toBe('My rooms');
    expect(page.querySelector('app-browser-data-notice')).not.toBeNull();
    expect(page.querySelector('app-saved-room-list')?.textContent).toContain('Sprint 42');
    expect(page.querySelector('app-browser-data-notice .backup-all')?.textContent).toContain(
      'Back up all as CSV',
    );
  });

  async function forgetSprint(page: HTMLElement): Promise<void> {
    page.querySelector<HTMLButtonElement>('.room .menu-trigger')?.click();
    await fixture.whenStable();
    [...page.querySelectorAll<HTMLElement>('[role="menuitem"]')]
      .find((item) => item.textContent.trim() === 'Forget')
      ?.click();
    await fixture.whenStable();
    expect(page.querySelector('dialog')?.hasAttribute('open')).toBe(true);
    // A click no press led to is assistive technology's, which confirms without the hold.
    page.querySelector<HTMLButtonElement>('dialog app-hold-button button')?.click();
    await fixture.whenStable();
  }

  it('should warn before forgetting, then drop the room once confirmed', async () => {
    const page = render(true);
    TestBed.inject(IAuthService).signInAsGuest('Maya').subscribe();

    await forgetSprint(page);

    expect(page.querySelector('dialog')?.hasAttribute('open')).toBe(false);
    expect(page.querySelector('.empty')?.textContent).toContain('No rooms yet');
    expect(page.querySelector('.not-deleted')).toBeNull();
  });

  it('should say who to write to when this browser can no longer delete the data', async () => {
    const page = render(true);

    await forgetSprint(page);

    expect(page.querySelector('.not-deleted')?.textContent).toContain('was not deleted');
    expect(page.querySelector('.not-deleted a')?.getAttribute('href')).toBe(
      `mailto:${CONTACT_EMAIL}`,
    );
  });

  it('should offer to start a room when the list is empty', () => {
    const page = render(false);

    expect(page.querySelector('.empty')?.textContent).toContain('No rooms yet');
    expect(page.querySelector('app-saved-room-list')).toBeNull();
  });
});
