import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ModalDirective } from '@shared/directives/modal.directive';
import { IconName } from '@shared/enums/icon-name.enum';

let nextId = 0;

/**
 * A side sheet on the native `<dialog>` (like the other dialogs: focus is trapped, Escape closes
 * it), sliding in from the right; full screen on a phone. The body is projected.
 */
@Component({
  selector: 'app-sheet',
  imports: [IconComponent, ModalDirective],
  templateUrl: './sheet.component.html',
  styleUrl: './sheet.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SheetComponent {
  /** Whether the sheet shows. */
  public readonly open = input(false);
  /** The sheet's heading, which names the dialog. */
  public readonly heading = input.required<string>();
  /** A line under the heading. */
  public readonly text = input('');

  /** The sheet was closed (the × button or Escape). */
  public readonly closed = output();

  protected readonly titleId = `app-sheet-${String(nextId++)}`;
  protected readonly closeIcon = IconName.Close;
}
