import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MENU_FLIP_SPACE_PX } from '@shared/constants/menu.constants';
import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { type MenuEntry } from '@shared/interfaces/i-menu-entry';
import { MenuComponent } from './menu.component';

const ENTRIES: readonly MenuEntry[] = [
  { kind: MenuEntryKind.Action, id: 'edit', label: 'Edit story' },
  {
    kind: MenuEntryKind.Group,
    label: 'Status',
    choices: [
      { id: 'pending', label: 'To estimate', checked: true, dot: 'var(--pp-text-faint)' },
      { id: 'blocked', label: 'Blocked', checked: false },
    ],
  },
  { kind: MenuEntryKind.Separator },
  { kind: MenuEntryKind.Action, id: 'delete', label: 'Delete story', danger: true },
];

describe('MenuComponent', () => {
  let fixture: ComponentFixture<MenuComponent>;
  let host: HTMLElement;
  let picked: string[];

  beforeEach(() => {
    fixture = TestBed.createComponent(MenuComponent);
    fixture.componentRef.setInput('entries', ENTRIES);
    fixture.componentRef.setInput('label', 'Story actions');
    picked = [];
    fixture.componentInstance.itemPick.subscribe((id) => picked.push(id));
    document.body.append(fixture.nativeElement as HTMLElement);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    host.remove();
  });

  const trigger = (): HTMLButtonElement => host.querySelector('.menu-trigger')!;
  const menu = (): HTMLElement | null => host.querySelector('[role="menu"]');
  const items = (): HTMLElement[] =>
    Array.from(host.querySelectorAll<HTMLElement>('[role^="menuitem"]'));
  const press = async (target: HTMLElement, key: string): Promise<void> => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    await fixture.whenStable();
  };
  const openByClick = async (): Promise<void> => {
    trigger().click();
    await fixture.whenStable();
  };

  it('should describe a closed menu button when it starts', () => {
    expect(trigger().getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().getAttribute('aria-controls')).toBeNull();
    expect(menu()).toBeNull();
  });

  it('should open, focus the first item and point the button at the menu when clicked', async () => {
    await openByClick();

    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(menu()?.id);
    expect(document.activeElement).toBe(items().at(0));
    expect(items().map((item) => item.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);
  });

  it('should draw radio choices, the checked one marked, with their dot', async () => {
    await openByClick();

    const radios = host.querySelectorAll('[role="menuitemradio"]');
    expect(Array.from(radios, (radio) => radio.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
    ]);
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Status');
    expect(host.querySelectorAll('.menu__dot')).toHaveLength(1);
    expect(host.querySelector('.menu__item--danger')?.textContent.trim()).toBe('Delete story');
  });

  it('should close and return focus to the button when clicked again', async () => {
    await openByClick();
    await openByClick();

    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('should open at the last item when ArrowUp is pressed on the button', async () => {
    await press(trigger(), 'ArrowUp');

    expect(document.activeElement).toBe(items().at(-1));
  });

  it('should open at the first item when ArrowDown is pressed on the button', async () => {
    await press(trigger(), 'ArrowDown');

    expect(document.activeElement).toBe(items().at(0));
  });

  it('should ignore other keys on the button', async () => {
    await press(trigger(), 'a');

    expect(menu()).toBeNull();
  });

  it('should move with the arrow keys, wrapping round, and jump with Home and End', async () => {
    await openByClick();
    const list = menu()!;

    await press(list, 'ArrowUp');
    expect(document.activeElement).toBe(items().at(3));
    await press(list, 'ArrowDown');
    expect(document.activeElement).toBe(items().at(0));
    await press(list, 'End');
    expect(document.activeElement).toBe(items().at(3));
    await press(list, 'Home');
    expect(document.activeElement).toBe(items().at(0));
  });

  it('should jump to the next item starting with a typed letter', async () => {
    await openByClick();

    await press(menu()!, 'b');

    expect(document.activeElement).toBe(items().at(2));
  });

  it('should stay put when no item starts with the typed letter or the key is a space', async () => {
    await openByClick();

    await press(menu()!, 'z');
    await press(menu()!, ' ');

    expect(document.activeElement).toBe(items().at(0));
  });

  it('should close and focus the button when Escape is pressed', async () => {
    await openByClick();

    await press(menu()!, 'Escape');

    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('should emit the item and close when an item is picked', async () => {
    await openByClick();

    items().at(2)?.click();
    await fixture.whenStable();

    expect(picked).toEqual(['blocked']);
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('should close without moving focus when pressed outside', async () => {
    await openByClick();

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();

    expect(menu()).toBeNull();
  });

  it('should stay open when pressed inside', async () => {
    await openByClick();

    items()
      .at(1)
      ?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();

    expect(menu()).not.toBeNull();
  });

  it('should close when the focus leaves the menu, but not when it moves inside', async () => {
    await openByClick();
    const list = menu()!;

    list.dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: items().at(1) ?? null }),
    );
    await fixture.whenStable();
    expect(menu()).not.toBeNull();

    list.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
    await fixture.whenStable();
    expect(menu()).toBeNull();
  });

  it('should pin the popup under its button, lined up with its end edge', async () => {
    vi.spyOn(trigger(), 'getBoundingClientRect').mockReturnValue({
      top: 100,
      bottom: 140,
      left: 300,
      right: 340,
    } as DOMRect);

    await openByClick();

    const style = menu()!.style;
    expect([style.top, style.bottom, style.left]).toEqual(['146px', '', '']);
    expect(style.right).toBe(`${String(document.documentElement.clientWidth - 340)}px`);
  });

  it('should open upwards when the button is near the bottom of the window', async () => {
    const top = window.innerHeight - MENU_FLIP_SPACE_PX;
    vi.spyOn(trigger(), 'getBoundingClientRect').mockReturnValue({
      top,
      bottom: top + 1,
      left: 0,
      right: 40,
    } as DOMRect);

    await openByClick();

    expect(menu()?.classList).toContain('menu--up');
    expect([menu()!.style.top, menu()!.style.bottom]).toEqual([
      '',
      `${String(MENU_FLIP_SPACE_PX + 6)}px`,
    ]);
  });

  it('should line the popup up with the start edge when asked', async () => {
    vi.spyOn(trigger(), 'getBoundingClientRect').mockReturnValue({
      top: 0,
      bottom: 40,
      left: 24,
      right: 64,
    } as DOMRect);
    fixture.componentRef.setInput('align', 'start');
    await openByClick();

    expect(menu()?.getAttribute('data-align')).toBe('start');
    expect([menu()!.style.left, menu()!.style.right]).toEqual(['24px', '']);
  });

  it('should follow its button when the page scrolls, and stop measuring once closed', async () => {
    const box = vi.spyOn(trigger(), 'getBoundingClientRect').mockReturnValue({
      top: 100,
      bottom: 140,
      left: 0,
      right: 40,
    } as DOMRect);
    await openByClick();
    box.mockReturnValue({ top: 60, bottom: 100, left: 0, right: 40 } as DOMRect);

    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(menu()!.style.top).toBe('106px');
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    box.mockClear();
    window.dispatchEvent(new Event('resize'));

    expect(box).not.toHaveBeenCalled();
  });

  it('should ignore presses and focus changes while closed', () => {
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    host.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

    expect(menu()).toBeNull();
  });
});
