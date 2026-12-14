import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ModalDirective } from '@shared/directives/modal.directive';
import { type Story } from '@shared/models/story.model';

/** Asks the moderator before a story is deleted: it, its estimate and its rounds go for good. */
@Component({
  selector: 'app-delete-story-dialog',
  imports: [ModalDirective],
  templateUrl: './delete-story-dialog.component.html',
  styleUrl: './delete-story-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteStoryDialogComponent {
  /** The story about to be deleted; the dialog shows while there is one. */
  public readonly story = input<Story | null>(null);

  /** Delete it after all. */
  public readonly confirmDelete = output();
  /** Keep it (Cancel, Escape or the backdrop's close). */
  public readonly closed = output();
}
