import { Injectable, computed, inject } from '@angular/core';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationStart,
  Router,
} from '@angular/router';
import { type Observable, filter, map, tap } from 'rxjs';
import { ViewModel } from '@shared/base/view-model';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { roomIdInUrl } from '@shared/utils/room-id.util';

/**
 * Which room is opening, if any: from the moment the router starts towards `/r/:id` until the
 * navigation ends. The room's guard checks the seat in that time, before the page exists, so this
 * is what lets the shell draw the room's skeleton instead of a blank page.
 */
@Injectable()
export class PendingRoomViewModel extends ViewModel<string | null> {
  /** The id of the room being opened, or `null`. */
  public readonly roomId = computed(() => this.data() ?? null);
  /** Its name as this browser saved it, or `null` for a room never opened here. */
  public readonly name = computed(() => {
    const id = this.roomId();
    return this.myRooms.rooms().find((room) => room.id === id)?.name ?? null;
  });

  private readonly router = inject(Router);
  private readonly myRooms = inject(MyRoomsService);

  protected override attachViewHandler(): Observable<unknown> {
    return this.router.events.pipe(
      filter(
        (event) =>
          event instanceof NavigationStart ||
          event instanceof NavigationEnd ||
          event instanceof NavigationCancel ||
          event instanceof NavigationError ||
          event instanceof NavigationSkipped,
      ),
      // A start towards a room shows the skeleton; whatever ends the navigation hides it.
      map((event) => (event instanceof NavigationStart ? roomIdInUrl(event.url) : null)),
      tap((roomId) => {
        this.setData(roomId);
      }),
    );
  }
}
