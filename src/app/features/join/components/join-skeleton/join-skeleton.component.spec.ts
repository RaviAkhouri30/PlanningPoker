import { TestBed } from '@angular/core/testing';
import { JoinSkeletonComponent } from './join-skeleton.component';

describe('JoinSkeletonComponent', () => {
  function render(): HTMLElement {
    const fixture = TestBed.createComponent(JoinSkeletonComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should announce the loading under a heading when it renders', () => {
    const status = render().querySelector('[role="status"]');

    expect(status?.querySelector('h1')?.textContent).toBe('Opening the room…');
    expect(status?.getAttribute('aria-busy')).toBe('true');
  });

  it('should draw one swatch per seat colour when it renders', () => {
    expect(render().querySelectorAll('.form__swatch')).toHaveLength(6);
  });

  it('should hide the ghost form from screen readers when it renders', () => {
    expect(render().querySelector('.form')?.getAttribute('aria-hidden')).toBe('true');
  });
});
