import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { SheetComponent } from './sheet.component';

describe('SheetComponent', () => {
  let fixture: ComponentFixture<SheetComponent>;
  let dialog: HTMLDialogElement;
  let closes: number;

  beforeEach(() => {
    fixture = TestBed.createComponent(SheetComponent);
    fixture.componentRef.setInput('heading', 'Room settings');
    fixture.componentRef.setInput('open', true);
    closes = 0;
    fixture.componentInstance.closed.subscribe(() => closes++);
    fixture.detectChanges();
    dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
  });

  it('should open, named by its heading, without a text line when none is given', () => {
    const title = dialog.querySelector('h2');

    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.getAttribute('aria-labelledby')).toBe(title?.id);
    expect(title?.textContent).toBe('Room settings');
    expect(dialog.querySelector('.sheet__text')).toBeNull();
  });

  it('should show the text line when one is given', () => {
    fixture.componentRef.setInput('text', 'Only you see these');
    fixture.detectChanges();

    expect(dialog.querySelector('.sheet__text')?.textContent).toBe('Only you see these');
  });

  it('should close when the close button is pressed', () => {
    dialog.querySelector<HTMLButtonElement>('button[aria-label="Close"]')?.click();

    expect(closes).toBe(1);
  });

  it('should close when pressed and released outside the sheet, on its backdrop', () => {
    dialog.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new Event('click', { bubbles: true }));

    expect(closes).toBe(1);
  });

  it('should stay open when a click lands inside, or a drag starts inside and ends outside', () => {
    const panel = dialog.querySelector<HTMLElement>('.sheet__panel')!;
    panel.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    panel.dispatchEvent(new Event('click', { bubbles: true }));
    panel.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new Event('click', { bubbles: true }));

    expect(closes).toBe(0);
  });
});
