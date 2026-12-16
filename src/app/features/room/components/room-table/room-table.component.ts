import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { type ISeatRows } from '../../models/seat-layout';
import { TablePhase } from '../../models/table-phase.enum';
import { TableSeatComponent } from '../table-seat/table-seat.component';

/** Empty chairs in each row while the moderator waits alone. */
const CHAIRS_TOP = 3;

/**
 * The room's table: a white surface with a row of seats above and below a recessed mat. The page
 * projects what the mat shows (the count and Reveal, or the results). The table and the mat have
 * a fixed size in every phase (the owner's rule), so the flip never moves anything. While the
 * moderator is alone, dashed chairs invite the team.
 */
@Component({
  selector: 'app-room-table',
  imports: [NgTemplateOutlet, IconComponent, TableSeatComponent],
  templateUrl: './room-table.component.html',
  styleUrl: './room-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-phase]': 'phase()' },
})
export class RoomTableComponent {
  /** The seats, split into the two rows. */
  public readonly rows = input.required<ISeatRows>();
  /** What the middle shows. */
  public readonly phase = input(TablePhase.Idle);

  /** An empty chair was clicked: invite the team. */
  public readonly invite = output();

  protected readonly revealed = computed(() => this.phase() === TablePhase.Revealed);
  protected readonly empty = computed(() => this.phase() === TablePhase.Empty);
  protected readonly topChairs = computed(() =>
    this.empty() ? range(CHAIRS_TOP - this.rows().top.length) : [],
  );
  /** One chair each side of the host. */
  protected readonly sideChairs = computed(() => (this.empty() ? range(1) : []));
  protected readonly plusIcon = IconName.Plus;
}

function range(count: number): readonly number[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => index);
}
