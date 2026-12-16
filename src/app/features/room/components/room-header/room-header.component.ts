import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { AvatarComponent } from '@shared/components/avatar/avatar.component';
import { IconComponent } from '@shared/components/icon/icon.component';
import { LogoComponent } from '@shared/components/logo/logo.component';
import { MenuComponent } from '@shared/components/menu/menu.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { type Room } from '@shared/models/room.model';
import { ThemeService } from '@shared/services/theme.service';
import { HeaderMenuAction, headerActionOf, headerMenu, themeOf } from '../../models/header-menu';
import { type ISeatView } from '../../models/i-seat-view';
import { TimerPhase } from '../../models/timer-phase.enum';
import { TourTarget } from '../../models/tour-target.enum';

/** Faces in the presence stack before the rest are counted. */
const STACK_FACES = 4;
/** The timer ring's circumference (r = 9). */
const RING_LENGTH = 56.5;

/**
 * The room's sticky bar: the room's name, its code (a chip that copies the link), who's here, the
 * round timer with a draining ring, Room settings (moderator), Invite, and "⋯" (Add story, My
 * rooms, the tour, the theme). It sets the theme through the root `ThemeService` directly, as the
 * theme toggle does: the setting is app-wide and a view model would only pass the call along.
 */
@Component({
  selector: 'app-room-header',
  imports: [LogoComponent, IconComponent, AvatarComponent, MenuComponent],
  templateUrl: './room-header.component.html',
  styleUrl: './room-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomHeaderComponent {
  /** The room. */
  public readonly room = input.required<Room>();
  /** The people online, for the presence stack. */
  public readonly online = input<readonly ISeatView[]>([]);
  /** `mm:ss` left on the round countdown. */
  public readonly timer = input('00:00');
  /** Where the countdown stands, for its colour. */
  public readonly timerPhase = input(TimerPhase.Idle);
  /** The share of the round's time left, 0–1, for the ring. */
  public readonly timeLeft = input(1);
  /** Whether this person moderates: Room settings and Add story. */
  public readonly isModerator = input(false);

  /** Asked to open the invite dialog. */
  public readonly invite = output();
  /** Asked to copy the room's link. */
  public readonly copyLink = output();
  /** Asked to open Room settings. */
  public readonly settings = output();
  /** Asked to open the "Add a story" dialog. */
  public readonly addStory = output();
  /** Asked to go to My rooms. */
  public readonly myRooms = output();
  /** Asked to replay the guided tour. */
  public readonly tourStart = output();

  protected readonly faces = computed(() => this.online().slice(0, STACK_FACES));
  protected readonly more = computed(() => Math.max(0, this.online().length - STACK_FACES));
  protected readonly ringLength = RING_LENGTH;
  protected readonly ringOffset = computed(() =>
    (RING_LENGTH * (1 - Math.min(1, Math.max(0, this.timeLeft())))).toFixed(1),
  );
  protected readonly menu = computed(() => headerMenu(this.isModerator(), this.theme.mode()));
  protected readonly icons = IconName;
  protected readonly targets = TourTarget;

  // Read lazily by the computeds above, so declaring it after them is safe.
  private readonly theme = inject(ThemeService);
  private readonly commands = new Map<HeaderMenuAction, () => void>([
    [
      HeaderMenuAction.AddStory,
      (): void => {
        this.addStory.emit();
      },
    ],
    [
      HeaderMenuAction.MyRooms,
      (): void => {
        this.myRooms.emit();
      },
    ],
    [
      HeaderMenuAction.Tour,
      (): void => {
        this.tourStart.emit();
      },
    ],
  ]);

  /** Runs a menu pick: a command, or a theme. */
  protected onMenu(id: string): void {
    const action = headerActionOf(id);
    if (action !== null) {
      this.commands.get(action)?.();
      return;
    }
    const mode = themeOf(id);
    if (mode !== null) {
      this.theme.set(mode);
    }
  }
}
