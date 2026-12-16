import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SkeletonShape } from '@shared/enums/skeleton-shape.enum';

/**
 * A placeholder block that shimmers while the content it stands for loads. Hidden from screen
 * readers: the page around it announces the loading once (`role="status"`). The parent sizes it
 * with a class; the shimmer stops under reduced motion.
 */
@Component({
  selector: 'app-skeleton',
  template: '',
  styleUrl: './skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[attr.data-shape]': 'shape()' },
})
export class SkeletonComponent {
  /** The block's outline. */
  public readonly shape = input(SkeletonShape.Line);
}
