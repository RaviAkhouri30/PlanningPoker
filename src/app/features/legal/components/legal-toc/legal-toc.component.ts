import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type ILegalSection } from '../../models/legal-sections.constants';

/**
 * A legal page's table of contents: a link to each section, kept in view beside the text on a
 * desktop. The router scrolls to the section (anchor scrolling is on in `app.config.ts`).
 */
@Component({
  selector: 'app-legal-toc',
  imports: [RouterLink],
  templateUrl: './legal-toc.component.html',
  styleUrl: './legal-toc.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LegalTocComponent {
  /** The page's sections, in order. */
  public readonly sections = input.required<readonly ILegalSection[]>();
}
