import { TestBed } from '@angular/core/testing';
import { SettleEstimateComponent } from './settle-estimate.component';

describe('SettleEstimateComponent', () => {
  function render(suggested: string | null = '5') {
    const fixture = TestBed.createComponent(SettleEstimateComponent);
    fixture.componentRef.setInput('suggested', suggested);
    fixture.componentRef.setInput('picks', [
      { value: '5', note: 'median' },
      { value: '8', note: '' },
    ]);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const accepted: string[] = [];
    fixture.componentInstance.accept.subscribe((value) => accepted.push(value));
    const input = element.querySelector<HTMLInputElement>('#settle-value')!;
    const type = (value: string): void => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const submit = (): void => {
      element.querySelector('form')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    return { fixture, element, accepted, type, submit };
  }

  it('should name Accept for the median and save it when the field is empty', () => {
    const { element, accepted, submit } = render();

    expect(element.querySelector('.settle__accept')?.textContent.trim()).toBe('Accept 5');
    submit();

    expect(accepted).toEqual(['5']);
  });

  it('should name Accept for the typed value and save it trimmed', () => {
    const { element, accepted, type, submit } = render();

    type(' 6 ');
    expect(element.querySelector('.settle__accept')?.textContent.trim()).toBe('Accept 6');
    submit();

    expect(accepted).toEqual(['6']);
    expect(element.querySelector<HTMLInputElement>('#settle-value')?.value).toBe('');
  });

  it('should put a quick pick in the field and mark it chosen', () => {
    const { fixture, element } = render();
    const chips = element.querySelectorAll<HTMLButtonElement>('.chip');

    chips.item(1).click();
    fixture.detectChanges();

    expect(element.querySelector<HTMLInputElement>('#settle-value')?.value).toBe('8');
    expect(chips.item(1).classList).toContain('chip--on');
    expect(chips.item(0).querySelector('.chip__note')?.textContent).toBe('median');
  });

  it('should show an alert when there is nothing to accept', () => {
    const { element, accepted, type, submit } = render(null);

    submit();

    expect(accepted).toEqual([]);
    expect(element.querySelector('[role="alert"]')).not.toBeNull();
    expect(element.querySelector('#settle-value')?.getAttribute('aria-invalid')).toBe('true');
    type('3');
    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it('should refuse a value longer than the limit', () => {
    const { accepted, type, submit } = render();

    type('123456789');
    submit();

    expect(accepted).toEqual([]);
  });

  it('should refuse a negative value and say why when one is typed', () => {
    const { accepted, type, submit, element } = render();

    type('-9999999');
    submit();

    expect(accepted).toEqual([]);
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('0 or more');
  });

  it('should flag a minus sign as soon as it is typed', () => {
    const { type, element } = render();

    type('-');

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('0 or more');
  });

  it('should ask to vote again', () => {
    const { fixture, element } = render();
    let again = 0;
    fixture.componentInstance.voteAgain.subscribe(() => (again += 1));

    element.querySelector<HTMLButtonElement>('.settle__again')!.click();

    expect(again).toBe(1);
  });
});
