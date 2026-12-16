import { TestBed } from '@angular/core/testing';
import { RANDOM } from '@core/tokens/random.token';
import { SparklesComponent } from './sparkles.component';

describe('SparklesComponent', () => {
  function render(random: number, inputs: Record<string, number> = {}): HTMLElement {
    TestBed.configureTestingModule({ providers: [{ provide: RANDOM, useValue: () => random }] });
    const fixture = TestBed.createComponent(SparklesComponent);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should scatter twelve decorative sparks when given no count', () => {
    const element = render(0);

    expect(element.querySelectorAll('.spark')).toHaveLength(12);
    expect(element.getAttribute('aria-hidden')).toBe('true');
  });

  it('should send each spark out at the spread, after the wait, when the dice come up low', () => {
    const element = render(0, { count: 4, spread: 100, delay: 200 });
    const first = element.querySelector<HTMLElement>('.spark');

    expect(first?.style.getPropertyValue('--spark-x')).toBe('70px');
    expect(first?.style.getPropertyValue('--spark-y')).toBe('0px');
    expect(first?.style.getPropertyValue('--spark-size')).toBe('5px');
    expect(first?.style.getPropertyValue('--delay')).toBe('200ms');
    expect(first?.dataset['hue']).toBe('0');
    expect(first?.classList).toContain('spark--star');
  });

  it('should draw round glints in the last colour when the dice come up high', () => {
    const element = render(0.99, { count: 1 });
    const spark = element.querySelector<HTMLElement>('.spark');

    expect(spark?.dataset['hue']).toBe('4');
    expect(spark?.classList).not.toContain('spark--star');
    expect(spark?.style.getPropertyValue('--spark-size')).toBe('12px');
  });
});
