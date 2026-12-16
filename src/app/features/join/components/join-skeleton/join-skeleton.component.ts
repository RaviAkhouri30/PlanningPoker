import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SkeletonComponent } from '@shared/components/skeleton/skeleton.component';
import { SkeletonShape } from '@shared/enums/skeleton-shape.enum';

/** Colour swatches drawn in the ghost form: one per seat colour. */
const GHOST_SWATCHES = 6;

/** @returns `count` indexes to draw ghosts with. */
function ghosts(count: number): readonly number[] {
  return Array.from({ length: count }, (_, index) => index);
}

/**
 * The join page while the room loads: the room preview and the join form drawn in their places,
 * so the page doesn't jump when the room arrives. The preview's heading announces the loading.
 */
@Component({
  selector: 'app-join-skeleton',
  imports: [SkeletonComponent],
  templateUrl: './join-skeleton.component.html',
  styleUrl: './join-skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JoinSkeletonComponent {
  protected readonly swatches = ghosts(GHOST_SWATCHES);
  protected readonly shapes = SkeletonShape;
}
