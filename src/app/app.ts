import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PendingRoomComponent } from '@shared/components/pending-room/pending-room.component';
import { SiteFooterComponent } from '@shared/components/site-footer/site-footer.component';
import { ToastComponent } from '@shared/components/toast/toast.component';

/**
 * Root component. Holds no state or logic: it hosts the routed page, the room skeleton while a room
 * opens, the copyright footer and the toast.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PendingRoomComponent, SiteFooterComponent, ToastComponent],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
