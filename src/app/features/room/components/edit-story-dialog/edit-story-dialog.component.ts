import { ChangeDetectionStrategy, Component, effect, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { IconComponent } from '@shared/components/icon/icon.component';
import { LIMITS } from '@shared/constants/limits.constants';
import { ModalDirective } from '@shared/directives/modal.directive';
import { IconName } from '@shared/enums/icon-name.enum';
import { type Story } from '@shared/models/story.model';
import { TextValidators } from '@shared/validators/text.validators';
import { type IStoryDraft } from '../../models/story-draft.util';
import { StoryCautionComponent } from '../story-caution/story-caution.component';

/**
 * The moderator's "Edit story" dialog: the key, title and notes, filled in from the story. Its
 * status and estimate don't change here (the ⋮ menu and the vote do that).
 */
@Component({
  selector: 'app-edit-story-dialog',
  imports: [ReactiveFormsModule, IconComponent, ModalDirective, StoryCautionComponent],
  templateUrl: './edit-story-dialog.component.html',
  styleUrl: './edit-story-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditStoryDialogComponent {
  /** The story being edited; the dialog shows while there is one. */
  public readonly story = input<Story | null>(null);

  /** The edited key, title and notes. */
  public readonly save = output<IStoryDraft>();
  /** Closed without saving (Cancel, Escape or the close button). */
  public readonly closed = output();

  protected readonly form = new FormGroup({
    key: new FormControl('', {
      nonNullable: true,
      validators: [TextValidators.notBlank, TextValidators.maxTrimmed(LIMITS.storyKey)],
    }),
    title: new FormControl('', {
      nonNullable: true,
      validators: [TextValidators.notBlank, TextValidators.maxTrimmed(LIMITS.storyTitle)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [TextValidators.maxTrimmed(LIMITS.storyDescription)],
    }),
  });
  protected readonly limits = LIMITS;
  protected readonly closeIcon = IconName.Close;

  public constructor() {
    // Each story opens with its own values; the form is this dialog's UI state, not the page's.
    effect(() => {
      const story = this.story();
      if (story !== null) {
        this.form.reset({ key: story.key, title: story.title, description: story.description });
      }
    });
  }

  /** Sends the edit, or shows what is wrong. */
  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.save.emit(this.form.getRawValue());
  }
}
