import { testBackendProviders } from '@shared/testing/test-backend';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { COPYRIGHT_NOTICE } from '@shared/constants/legal.constants';
import TermsPageComponent from './terms-page.component';
import { TERMS_SECTIONS } from './models/legal-sections.constants';

describe('TermsPageComponent', () => {
  function render(): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([]), testBackendProviders()] });
    const fixture = TestBed.createComponent(TermsPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should state the copyright when the terms are shown', () => {
    const element = render();

    expect(element.querySelector('h1')?.textContent).toContain('Terms of use');
    expect(element.textContent).toContain(COPYRIGHT_NOTICE);
  });

  it('should say that notes are optional and saved when the terms are shown', () => {
    const text = render().textContent;

    expect(text).toContain('The Notes field is optional');
    expect(text).toContain('saved online with the story');
  });

  it('should say no account is needed when the terms are shown', () => {
    const element = render();

    const headings = Array.from(element.querySelectorAll('h2'), (heading) => heading.textContent);
    expect(headings).toContain('Do I need an account?');
    expect(element.textContent).toContain('as a guest');
  });

  it('should list each section in the contents, by its heading, when the page is shown', () => {
    const element = render();

    for (const section of TERMS_SECTIONS) {
      expect(element.querySelector(`h2#${section.id}`)?.textContent.trim()).toBe(section.title);
    }
    expect(element.querySelectorAll('h2')).toHaveLength(TERMS_SECTIONS.length);
  });

  it('should say when it was last updated, under the title, when the page is shown', () => {
    expect(render().querySelector('.legal-page__updated')?.textContent).toContain('Last updated');
  });
});
