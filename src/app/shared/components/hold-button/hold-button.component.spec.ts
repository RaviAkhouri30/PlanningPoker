import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HOLD_MESSAGES, HOLD_TO_CONFIRM_MS } from '@shared/constants/hold.constants';
import { HoldButtonComponent } from './hold-button.component';

describe('HoldButtonComponent', () => {
  const LABEL = 'Hold to delete permanently';
  let fixture: ComponentFixture<HoldButtonComponent>;
  let button: HTMLButtonElement;
  let held: number;

  function render(): void {
    fixture = TestBed.createComponent(HoldButtonComponent);
    fixture.componentRef.setInput('label', LABEL);
    held = 0;
    fixture.componentInstance.held.subscribe(() => (held += 1));
    fixture.detectChanges();
    button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
  }

  function fire(type: string, init: MouseEventInit = { button: 0 }): void {
    button.dispatchEvent(new MouseEvent(type, { bubbles: true, ...init }));
    fixture.detectChanges();
  }

  function key(type: string, init: KeyboardEventInit): KeyboardEvent {
    const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init });
    button.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  function shown(): string | undefined {
    return button.querySelector('.hold__text--shown')?.textContent;
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should say what it does, and how long to hold, when it renders', () => {
    render();

    expect(shown()).toBe(LABEL);
    expect((fixture.nativeElement as HTMLElement).style.getPropertyValue('--hold')).toBe(
      `${String(HOLD_TO_CONFIRM_MS)}ms`,
    );
  });

  it('should fill and fire only once it has been held to the end', () => {
    render();

    fire('pointerdown');
    expect(button.classList).toContain('hold--on');
    expect(shown()).toBe(HOLD_MESSAGES.holding);
    vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS - 1);
    expect(held).toBe(0);
    vi.advanceTimersByTime(1);
    fixture.detectChanges();

    expect(held).toBe(1);
    expect(button.classList).not.toContain('hold--on');
    expect(shown()).toBe(LABEL);
  });

  it.each(['pointerup', 'pointerleave', 'pointercancel', 'blur'])(
    'should cancel and ask for a longer hold when %s comes too soon',
    (type) => {
      render();
      fire('pointerdown');
      vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS / 2);

      fire(type);
      vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS);

      expect(held).toBe(0);
      expect(shown()).toBe(HOLD_MESSAGES.tooShort);
    },
  );

  it('should ignore a press with another mouse button', () => {
    render();

    fire('pointerdown', { button: 2 });
    vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS);

    expect(held).toBe(0);
    expect(button.classList).not.toContain('hold--on');
  });

  it('should take the click that ends a press as part of it, not as a confirmation', () => {
    render();
    fire('pointerdown');
    fire('pointerup');

    button.click();

    expect(held).toBe(0);
  });

  it('should confirm at once when assistive technology clicks it without a press', () => {
    render();

    button.click();

    expect(held).toBe(1);
  });

  it('should hold with Enter or Space, ignoring the key repeating', () => {
    render();

    const down = key('keydown', { key: 'Enter' });
    key('keydown', { key: 'Enter', repeat: true });
    vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS);

    expect(down.defaultPrevented).toBe(true);
    expect(held).toBe(1);
  });

  it('should cancel when the key is let go too soon', () => {
    render();
    key('keydown', { key: ' ' });

    const up = key('keyup', { key: ' ' });
    vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS);

    expect(up.defaultPrevented).toBe(true);
    expect(held).toBe(0);
    expect(shown()).toBe(HOLD_MESSAGES.tooShort);
  });

  it('should leave other keys alone', () => {
    render();

    const down = key('keydown', { key: 'Tab' });
    const up = key('keyup', { key: 'Tab' });
    vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS);

    expect(down.defaultPrevented).toBe(false);
    expect(up.defaultPrevented).toBe(false);
    expect(held).toBe(0);
  });

  it('should keep the phone menu away from a long press', () => {
    render();
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });

    button.dispatchEvent(menu);

    expect(menu.defaultPrevented).toBe(true);
  });
});
