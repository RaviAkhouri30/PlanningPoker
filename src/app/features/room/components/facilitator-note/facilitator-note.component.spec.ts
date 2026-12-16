import { TestBed } from '@angular/core/testing';
import { aPerson } from '../../testing/room-fixtures';
import { FacilitatorNoteComponent } from './facilitator-note.component';

describe('FacilitatorNoteComponent', () => {
  it('should say you are facilitating, with your avatar, and offer to vote too', () => {
    const fixture = TestBed.createComponent(FacilitatorNoteComponent);
    fixture.componentRef.setInput('me', aPerson('mod'));
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    let votes = 0;
    fixture.componentInstance.voteToo.subscribe(() => (votes += 1));

    element.querySelector<HTMLButtonElement>('.note__link')!.click();

    expect(element.querySelector('app-avatar')).not.toBeNull();
    expect(element.querySelector('.note__title')?.textContent).toBe('You’re facilitating');
    expect(votes).toBe(1);
  });

  it('should leave out the avatar before your seat loads', () => {
    const fixture = TestBed.createComponent(FacilitatorNoteComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-avatar')).toBeNull();
  });
});
