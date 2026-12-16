import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BackgroundDirective } from './background.directive';
import { DelayDirective } from './delay.directive';
import { PlaceDirective } from './place.directive';
import { RectDirective } from './rect.directive';
import { WidthPercentDirective } from './width-percent.directive';

@Component({
  selector: 'app-probe',
  imports: [
    DelayDirective,
    WidthPercentDirective,
    BackgroundDirective,
    RectDirective,
    PlaceDirective,
  ],
  template: `<i [appDelay]="110" [appWidthPercent]="40" appBackground="#DCD8FF"></i>
    <b [appRect]="{ top: 10, left: 20, width: 30, height: 40 }"></b>
    <u [appPlace]="{ top: null, bottom: 12, left: null, right: 8 }"></u>`,
})
class ProbeComponent {}

describe('style directives', () => {
  it('should pin an element by the edges it is given and leave the others unset', () => {
    const fixture = TestBed.createComponent(ProbeComponent);
    fixture.detectChanges();
    const element = (fixture.nativeElement as HTMLElement).querySelector('u')!;

    expect([
      element.style.top,
      element.style.bottom,
      element.style.left,
      element.style.right,
    ]).toEqual(['', '12px', '', '8px']);
  });

  it('should set the delay variable, width and background', () => {
    const fixture = TestBed.createComponent(ProbeComponent);
    fixture.detectChanges();
    const element = (fixture.nativeElement as HTMLElement).querySelector('i')!;

    expect(element.style.getPropertyValue('--delay')).toBe('110ms');
    expect(element.style.width).toBe('40%');
    expect(element.style.backgroundColor).toBe('rgb(220, 216, 255)');
  });

  it('should place an element over a box when given its rectangle', () => {
    const fixture = TestBed.createComponent(ProbeComponent);
    fixture.detectChanges();
    const element = (fixture.nativeElement as HTMLElement).querySelector('b')!;

    expect([
      element.style.top,
      element.style.left,
      element.style.width,
      element.style.height,
    ]).toEqual(['10px', '20px', '30px', '40px']);
  });
});
