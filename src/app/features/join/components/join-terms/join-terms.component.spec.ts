import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { JoinTermsComponent } from './join-terms.component';

describe('JoinTermsComponent', () => {
  it('should ask to go on when the form is submitted', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(JoinTermsComponent);
    fixture.componentRef.setInput('control', new FormControl(false, { nonNullable: true }));
    const accept = vi.fn();
    fixture.componentInstance.accept.subscribe(accept);
    fixture.detectChanges();
    const form = (fixture.nativeElement as HTMLElement).querySelector('form');

    form?.dispatchEvent(new Event('submit', { cancelable: true }));

    expect(accept).toHaveBeenCalledTimes(1);
  });
});
