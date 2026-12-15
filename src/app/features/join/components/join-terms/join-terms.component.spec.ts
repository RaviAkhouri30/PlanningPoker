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

  it('should say the terms changed when this browser accepted an older version', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(JoinTermsComponent);
    fixture.componentRef.setInput('control', new FormControl(false, { nonNullable: true }));
    fixture.componentRef.setInput('updated', true);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain(
      'updated our terms',
    );
  });
});
