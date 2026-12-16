import { TestBed } from '@angular/core/testing';
import { CardPickerComponent } from './card-picker.component';

describe('CardPickerComponent', () => {
  const cards = ['1', '2', '3', 'break'];

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(CardPickerComponent);
    fixture.componentRef.setInput('cards', cards);
    fixture.componentRef.setInput('enabled', true);
    fixture.componentRef.setInput('title', 'Pick your card');
    fixture.componentRef.setInput('hint', 'You can change it until the flip.');
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = [...element.querySelectorAll<HTMLButtonElement>('.card')];
    return { fixture, element, buttons };
  }

  const press = (button: HTMLButtonElement, key: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    button.dispatchEvent(event);
    return event;
  };

  it('should show the cards in one toolbar under a title, rows of half the deck at least four', () => {
    const { element, buttons } = render();

    expect(element.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toBe('Your card');
    expect(element.querySelector('[role="toolbar"]')?.getAttribute('data-per-row')).toBe('4');
    expect(element.querySelector('.picker__title')?.textContent).toBe('Pick your card');
    expect(buttons.map((button) => button.tabIndex)).toEqual([0, -1, -1, -1]);
    expect(buttons.at(-1)?.getAttribute('aria-label')).toBe('I need a break');
  });

  it('should lay a long deck in rows of seven at most', () => {
    const deck = Array.from({ length: 13 }, (_, index) => String(index));

    const { element } = render({ cards: deck });

    expect(element.querySelector('[role="toolbar"]')?.getAttribute('data-per-row')).toBe('7');
  });

  it('should pick a card on click', () => {
    const { fixture, buttons } = render();
    const picks: string[] = [];
    fixture.componentInstance.pick.subscribe((card) => picks.push(card));

    buttons[1]!.click();

    expect(picks).toEqual(['2']);
  });

  it('should mark your vote and make it the tab stop', () => {
    const { element, buttons } = render({ picked: '3' });

    expect(buttons[2]?.getAttribute('aria-pressed')).toBe('true');
    expect(buttons[2]?.tabIndex).toBe(0);
    expect(element.querySelector('.picker__vote')?.textContent).toContain('3');
  });

  it('should call the break card "break" in your vote', () => {
    const { element } = render({ picked: 'break' });

    expect(element.querySelector('.picker__vote strong')?.textContent).toBe('break');
  });

  it('should move the focus with the arrows, wrapping, and jump with Home and End', () => {
    const { buttons } = render();

    const event = press(buttons[0]!, 'ArrowLeft');
    expect(document.activeElement).toBe(buttons[3]);
    expect(event.defaultPrevented).toBe(true);
    press(buttons[3]!, 'ArrowDown');
    expect(document.activeElement).toBe(buttons[0]);
    press(buttons[0]!, 'End');
    expect(document.activeElement).toBe(buttons[3]);
    press(buttons[3]!, 'Home');
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('should leave other keys alone', () => {
    const { buttons } = render();

    expect(press(buttons[0]!, 'a').defaultPrevented).toBe(false);
  });

  it('should disable the cards and hide the keys when voting is closed', () => {
    const { element, buttons } = render({ enabled: false });

    expect(buttons.every((button) => button.disabled)).toBe(true);
    expect(element.querySelector('.picker__keys')).toBeNull();
  });
});
