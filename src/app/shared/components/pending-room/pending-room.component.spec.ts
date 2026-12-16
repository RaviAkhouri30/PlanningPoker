import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RoomRole } from '@shared/enums/room-role.enum';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { testBackendProviders } from '@shared/testing/test-backend';
import { PendingRoomComponent } from './pending-room.component';

@Component({ selector: 'app-page', template: '<h1>Page</h1>' })
class PageComponent {}

describe('PendingRoomComponent', () => {
  let release: () => void;

  async function render() {
    TestBed.configureTestingModule({
      providers: [
        ...testBackendProviders(),
        provideRouter([
          { path: 'rooms', component: PageComponent },
          { path: 'r/:roomId/join', component: PageComponent },
          {
            path: 'r/:roomId',
            component: PageComponent,
            // The guard's seat check, held until the spec lets it through.
            canActivate: [
              () =>
                new Promise<boolean>(
                  (resolve) =>
                    (release = () => {
                      resolve(true);
                    }),
                ),
            ],
          },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(PendingRoomComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const settle = async (): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    };
    return { element, settle, router: TestBed.inject(Router) };
  }

  it('should draw the room skeleton while a room opens, named from this browser', async () => {
    const { element, settle, router } = await render();
    TestBed.inject(MyRoomsService).remember({
      id: 'sprint-42-x7k2qpm4hd9w',
      name: 'Sprint 42',
      code: 'AAAA-AAAA',
      role: RoomRole.Player,
      lastVisit: 0,
    });

    const navigation = router.navigateByUrl('/r/sprint-42-x7k2qpm4hd9w');
    await settle();
    expect(element.querySelector('app-room-skeleton h1')?.textContent).toBe('Opening Sprint 42…');
    release();
    await navigation;
    await settle();

    expect(element.querySelector('app-room-skeleton')).toBeNull();
  });

  it('should draw nothing on the way to other pages, the join page included', async () => {
    const { element, settle, router } = await render();

    void router.navigateByUrl('/r/sprint-42-x7k2qpm4hd9w/join');
    await settle();
    expect(element.querySelector('app-room-skeleton')).toBeNull();
    await router.navigateByUrl('/rooms');
    await settle();

    expect(element.querySelector('app-room-skeleton')).toBeNull();
  });
});
