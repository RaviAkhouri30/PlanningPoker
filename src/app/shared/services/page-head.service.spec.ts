import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { TitleStrategy, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { PageHeadService } from './page-head.service';

@Component({ template: '' })
class BlankComponent {}

describe('PageHeadService', () => {
  const canonical = (): HTMLLinkElement | null =>
    document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  const robots = (): string | null | undefined =>
    document.head.querySelector('meta[name="robots"]')?.getAttribute('content');

  async function harness(): Promise<RouterTestingHarness> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', title: 'Home', data: { indexed: true }, component: BlankComponent },
          { path: 'terms', title: 'Terms', data: { indexed: true }, component: BlankComponent },
          { path: 'r/:id', title: 'Room', component: BlankComponent },
          { path: 'untitled', component: BlankComponent },
        ]),
        { provide: TitleStrategy, useExisting: PageHeadService },
        { provide: APP_ORIGIN, useValue: 'https://example.test' },
      ],
    });
    return RouterTestingHarness.create();
  }

  afterEach(() => {
    canonical()?.remove();
    document.head.querySelector('meta[name="robots"]')?.remove();
  });

  it('should set the title and a canonical link without query or fragment when the page is indexed', async () => {
    const router = await harness();

    await router.navigateByUrl('/terms?from=footer#copyright');

    expect(TestBed.inject(Title).getTitle()).toBe('Terms');
    expect(canonical()?.href).toBe('https://example.test/terms');
    expect(robots()).toBeUndefined();
  });

  it('should mark the page noindex and drop the canonical link when it is a room', async () => {
    const router = await harness();
    await router.navigateByUrl('/');

    await router.navigateByUrl('/r/sprint-42');

    expect(robots()).toBe('noindex');
    expect(canonical()).toBeNull();
  });

  it('should lift noindex and reuse one canonical link when going back to an indexed page', async () => {
    const router = await harness();
    await router.navigateByUrl('/r/sprint-42');
    await router.navigateByUrl('/terms');

    await router.navigateByUrl('/');

    expect(robots()).toBeUndefined();
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(canonical()?.href).toBe('https://example.test/');
  });

  it('should keep the last title when a page has none', async () => {
    const router = await harness();
    await router.navigateByUrl('/terms');

    await router.navigateByUrl('/untitled');

    expect(TestBed.inject(Title).getTitle()).toBe('Terms');
  });
});
