import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FEATURES, QUESTIONS, STEPS } from '../models/landing-content.constants';
import { FaqListComponent } from './faq-list/faq-list.component';
import { FeatureGridComponent } from './feature-grid/feature-grid.component';
import { GuestAccountComponent } from './guest-account/guest-account.component';
import { JOIN_SLOT_MS, STAGE_JOINS } from '../models/hero-stage.constants';
import { HeroFloatsComponent } from './hero-floats/hero-floats.component';
import { HeroStageComponent } from './hero-stage/hero-stage.component';
import { HowItWorksComponent } from './how-it-works/how-it-works.component';
import { LandingFooterComponent } from './landing-footer/landing-footer.component';

/** The landing page's static sections, rendered from their content constants. */
describe('Landing sections', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  function render(component: Type<unknown>): HTMLElement {
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should number the steps', () => {
    expect(render(HowItWorksComponent).querySelectorAll('.step')).toHaveLength(STEPS.length);
  });

  it('should pick the card of each step from the hand', () => {
    const picked = [...render(HowItWorksComponent).querySelectorAll('.step__card--now')];

    expect(picked.map((card) => card.textContent.trim())).toEqual(['1', '2', '3']);
  });

  it('should show smart voting and every feature', () => {
    const grid = render(FeatureGridComponent);

    expect(grid.querySelectorAll('.feature')).toHaveLength(FEATURES.length);
    expect(grid.querySelectorAll('.bar')).toHaveLength(3);
    expect(grid.querySelector('.chip--accent')?.textContent).toContain('Suggested 5');
  });

  it('should compare guest and account and the typical tool', () => {
    const section = render(GuestAccountComponent);

    expect(section.querySelectorAll('.plan')).toHaveLength(2);
    expect(section.querySelector('caption')?.textContent).toContain('How PlanningPoker compares');
  });

  it('should list the questions with the first open', () => {
    const faq = render(FaqListComponent);

    expect(faq.querySelectorAll('details')).toHaveLength(QUESTIONS.length);
    expect(faq.querySelector('details')?.open).toBe(true);
  });

  it('should draw a decorative table and a footer', () => {
    expect(render(HeroStageComponent).getAttribute('aria-hidden')).toBe('true');
    expect(render(LandingFooterComponent).querySelectorAll('.footer__link')).toHaveLength(2);
  });

  it('should queue one join toast per seat, each in its own slot, when the hero floats render', () => {
    const toasts = render(HeroFloatsComponent).querySelectorAll<HTMLElement>('.float .float__in');

    expect(toasts).toHaveLength(STAGE_JOINS.length);
    expect(toasts[0]?.textContent).toContain('Mira joined via link');
    expect(toasts[1]?.style.getPropertyValue('--delay')).toBe(`${String(JOIN_SLOT_MS)}ms`);
  });
});
