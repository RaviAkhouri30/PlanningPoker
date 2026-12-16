import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LogoComponent } from '@shared/components/logo/logo.component';
import { SkeletonComponent } from '@shared/components/skeleton/skeleton.component';
import { SkeletonShape } from '@shared/enums/skeleton-shape.enum';

/** Seats drawn in each row of the ghost table. */
const GHOST_SEATS = 3;
/** Cards drawn in the ghost card row: a full modified Fibonacci deck. */
const GHOST_CARDS = 13;
/** Story rows drawn in the ghost rail. */
const GHOST_ROWS = 3;

/** @returns `count` indexes to draw ghosts with. */
function ghosts(count: number): readonly number[] {
  return Array.from({ length: count }, (_, index) => index);
}

/**
 * The room while it opens: the header, the table with its seats, the cards and the rail drawn in
 * their final places and sizes, so nothing moves when the room arrives. The mat says which room is
 * opening (its saved name, when this browser has been there).
 */
@Component({
  selector: 'app-room-skeleton',
  imports: [LogoComponent, SkeletonComponent],
  templateUrl: './room-skeleton.component.html',
  styleUrl: './room-skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Tells assistive technology the room is still loading; the real page replaces it.
  host: { 'aria-busy': 'true' },
})
export class RoomSkeletonComponent {
  /** The room's name, if this browser knows it. */
  public readonly name = input<string | null>(null);

  protected readonly title = computed(() => {
    const name = this.name();
    return name === null ? 'Opening the room…' : `Opening ${name}…`;
  });
  protected readonly seats = ghosts(GHOST_SEATS);
  protected readonly cards = ghosts(GHOST_CARDS);
  protected readonly rows = ghosts(GHOST_ROWS);
  protected readonly shapes = SkeletonShape;
}
