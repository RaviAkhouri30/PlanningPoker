import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TERMS_SECTIONS } from '../../models/legal-sections.constants';
import { LegalTocComponent } from './legal-toc.component';

describe('LegalTocComponent', () => {
  function render(): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LegalTocComponent);
    fixture.componentRef.setInput('sections', TERMS_SECTIONS);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should link to every section by its fragment when it renders', () => {
    const links = [...render().querySelectorAll('a')];

    expect(links.map((link) => link.textContent.trim())).toEqual(
      TERMS_SECTIONS.map((section) => section.title),
    );
    expect(links[0]?.getAttribute('href')).toBe('/#terms-copyright');
  });

  it('should name its navigation when it renders', () => {
    expect(render().querySelector('nav')?.getAttribute('aria-label')).toBe('On this page');
  });
});
