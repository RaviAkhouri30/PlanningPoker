import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RoomSkeletonComponent } from './room-skeleton.component';

describe('RoomSkeletonComponent', () => {
  function render(name: string | null): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(RoomSkeletonComponent);
    fixture.componentRef.setInput('name', name);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should say which room is opening, as the page heading in a status', () => {
    const element = render('Sprint 42');

    expect(element.querySelector('[role="status"] h1')?.textContent).toBe('Opening Sprint 42…');
  });

  it('should mark itself busy while the room loads', () => {
    expect(render(null).getAttribute('aria-busy')).toBe('true');
  });

  it('should say the room is opening when this browser does not know its name', () => {
    expect(render(null).querySelector('h1')?.textContent).toBe('Opening the room…');
  });

  it('should draw the seats, a full deck and the stories, hidden from screen readers', () => {
    const element = render(null);

    expect(element.querySelectorAll('.seat')).toHaveLength(6);
    expect(element.querySelectorAll('.panel__card')).toHaveLength(13);
    expect(element.querySelectorAll('.rail__row')).toHaveLength(3);
    for (const part of element.querySelectorAll('.row, .panel, .rail, .heading')) {
      expect(part.getAttribute('aria-hidden')).toBe('true');
    }
  });
});
