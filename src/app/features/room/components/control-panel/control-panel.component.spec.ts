import { TestBed } from '@angular/core/testing';
import { ControlPanelComponent } from './control-panel.component';

describe('ControlPanelComponent', () => {
  it('should be a named region, laid out in a row when asked', () => {
    const fixture = TestBed.createComponent(ControlPanelComponent);
    fixture.componentRef.setInput('label', 'Your card');
    fixture.componentRef.setInput('row', true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.getAttribute('role')).toBe('region');
    expect(element.getAttribute('aria-label')).toBe('Your card');
    expect(element.classList).toContain('panel--row');
  });

  it('should be called "Your controls" and stack by default', () => {
    const fixture = TestBed.createComponent(ControlPanelComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.getAttribute('aria-label')).toBe('Your controls');
    expect(element.classList).not.toContain('panel--row');
  });
});
