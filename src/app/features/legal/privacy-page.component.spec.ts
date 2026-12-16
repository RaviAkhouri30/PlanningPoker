import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CONTACT_EMAIL, INACTIVE_MONTHS } from '@shared/constants/legal.constants';
import { testBackendProviders } from '@shared/testing/test-backend';
import PrivacyPageComponent from './privacy-page.component';
import { PRIVACY_SECTIONS } from './models/legal-sections.constants';

describe('PrivacyPageComponent', () => {
  function render(): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([]), testBackendProviders()] });
    const fixture = TestBed.createComponent(PrivacyPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should say who to write to when the policy is shown', () => {
    const element = render();

    expect(element.querySelector('h1')?.textContent).toContain('Privacy policy');
    expect(element.querySelector('a[href^="mailto:"]')?.textContent).toBe(CONTACT_EMAIL);
  });

  it('should name every provider that handles data', () => {
    const text = render().textContent;

    for (const provider of ['Firebase', 'Firestore', 'reCAPTCHA', 'Azure']) {
      expect(text).toContain(provider);
    }
  });

  it('should say that notes are optional and what happens to them', () => {
    const text = render().textContent;

    expect(text).toContain('the Notes field is optional');
    expect(text).toContain('deleted with the story or the room');
  });

  it('should list the room settings the browser remembers', () => {
    const text = render().textContent;

    expect(text).toContain('the room settings you last chose');
  });

  it('should say how long rooms are kept', () => {
    expect(render().textContent).toContain(`${String(INACTIVE_MONTHS)} months without use`);
  });

  it('should list each section in the contents, by its heading, when the page is shown', () => {
    const element = render();

    for (const section of PRIVACY_SECTIONS) {
      expect(element.querySelector(`h2#${section.id}`)?.textContent.trim()).toBe(section.title);
    }
    expect(element.querySelectorAll('h2')).toHaveLength(PRIVACY_SECTIONS.length);
  });

  it('should say when it was last updated, under the title, when the page is shown', () => {
    expect(render().querySelector('.legal-page__updated')?.textContent).toContain('Last updated');
  });
});
