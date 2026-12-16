import { testBackendProviders } from '@shared/testing/test-backend';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import NotFoundPageComponent from './not-found-page.component';

describe('NotFoundPageComponent', () => {
  function render(): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([]), testBackendProviders()] });
    const fixture = TestBed.createComponent(NotFoundPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should say the page was not found when the address is unknown', () => {
    expect(render().querySelector('h1')?.textContent).toBe('Page not found');
  });

  it('should link back to the home page when the address is unknown', () => {
    const link = render().querySelector('a.btn');

    expect(link?.getAttribute('href')).toBe('/');
  });
});
