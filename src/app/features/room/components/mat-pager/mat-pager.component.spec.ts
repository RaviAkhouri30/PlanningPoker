import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MatPage } from '../../models/mat-page.enum';
import { MatPagerComponent } from './mat-pager.component';

describe('MatPagerComponent', () => {
  const LABELS = new Map([
    [MatPage.Round, 'Round'],
    [MatPage.Cards, 'Your cards'],
  ]);
  let fixture: ComponentFixture<MatPagerComponent>;
  let picks: MatPage[];

  function render(page: MatPage): HTMLElement {
    fixture = TestBed.createComponent(MatPagerComponent);
    fixture.componentRef.setInput('pages', [MatPage.Round, MatPage.Cards]);
    fixture.componentRef.setInput('page', page);
    fixture.componentRef.setInput('labels', LABELS);
    picks = [];
    fixture.componentInstance.pagePick.subscribe((picked) => picks.push(picked));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const tabs = (element: HTMLElement): HTMLButtonElement[] => [
    ...element.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
  ];
  const arrows = (element: HTMLElement): HTMLButtonElement[] => [
    ...element.querySelectorAll<HTMLButtonElement>('.pager__arrow'),
  ];

  it('should mark the current page as the selected tab of the mat panel when it renders', () => {
    const element = render(MatPage.Cards);

    expect(element.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe(
      'On the table',
    );
    expect(tabs(element).map((tab) => tab.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
    ]);
    expect(tabs(element).map((tab) => tab.tabIndex)).toEqual([-1, 0]);
    expect(tabs(element)[1]?.getAttribute('aria-controls')).toBe('mat-panel');
    expect(tabs(element)[1]?.textContent.trim()).toBe('Your cards');
  });

  it('should name the arrows by the page they show, and disable the one past the end', () => {
    const element = render(MatPage.Round);

    expect(arrows(element).map((arrow) => arrow.getAttribute('aria-label'))).toEqual([
      'Previous page',
      'Show Your cards',
    ]);
    expect(arrows(element)[0]?.disabled).toBe(true);
    expect(arrows(element)[1]?.disabled).toBe(false);
  });

  it('should pick the page an arrow or a tab points at when pressed', () => {
    const element = render(MatPage.Round);

    arrows(element)[1]?.click();
    tabs(element)[0]?.click();

    expect(picks).toEqual([MatPage.Cards, MatPage.Round]);
  });

  it('should ignore the arrow past the start when it is pressed anyway', () => {
    render(MatPage.Round);

    (fixture.componentInstance as unknown as { move(step: number): void }).move(-1);

    expect(picks).toEqual([]);
  });

  it('should move with the arrow keys, taking the focus along, and ignore other keys', () => {
    const element = render(MatPage.Cards);
    const [round, cards] = tabs(element);

    cards?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }));
    cards?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));

    expect(picks).toEqual([MatPage.Round]);
    expect(document.activeElement).toBe(round);
  });
});
