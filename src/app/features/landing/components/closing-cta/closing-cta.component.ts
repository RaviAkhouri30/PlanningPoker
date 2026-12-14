import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';
import { TermsCheckComponent } from '@shared/components/terms-check/terms-check.component';

/** The closing band: the same name field and terms box as the hero, and "Create room". */
@Component({
  selector: 'app-closing-cta',
  imports: [ReactiveFormsModule, TermsCheckComponent],
  templateUrl: './closing-cta.component.html',
  styleUrl: './closing-cta.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClosingCtaComponent {
  /** The hero's name control, shared so both fields stay in step. */
  public readonly name = input.required<FormControl<string>>();
  /** The hero's terms control, shared in the same way. */
  public readonly terms = input.required<FormControl<boolean>>();
  /** Show the terms box: this browser hasn't accepted them yet. */
  public readonly asksTerms = input(false);
  /** A room is being created. */
  public readonly creating = input(false);
  /** Asked to create the room. */
  public readonly create = output();

  /** The field has no form group (it shares the hero's control), so the page submit is stopped here. */
  protected submit(event: Event): void {
    event.preventDefault();
    this.create.emit();
  }
}
