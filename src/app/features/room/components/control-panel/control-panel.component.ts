import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The white panel under the table, the table's width: holds what you can do this round (your
 * cards as a player, the round tools as the moderator), projected by the page.
 */
@Component({
  selector: 'app-control-panel',
  template: '<ng-content />',
  styleUrl: './control-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'region', '[attr.aria-label]': 'label()', '[class.panel--row]': 'row()' },
})
export class ControlPanelComponent {
  /** The region's name. */
  public readonly label = input('Your controls');
  /** Lay the contents out in a row (the moderator's note and tools) rather than stacked. */
  public readonly row = input(false);
}
