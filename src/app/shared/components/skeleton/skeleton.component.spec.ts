import { TestBed } from '@angular/core/testing';
import { SkeletonShape } from '@shared/enums/skeleton-shape.enum';
import { SkeletonComponent } from './skeleton.component';

describe('SkeletonComponent', () => {
  function render(shape?: SkeletonShape): HTMLElement {
    const fixture = TestBed.createComponent(SkeletonComponent);
    if (shape !== undefined) {
      fixture.componentRef.setInput('shape', shape);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should be a hidden line when no shape is given', () => {
    const block = render();

    expect(block.getAttribute('aria-hidden')).toBe('true');
    expect(block.dataset['shape']).toBe(SkeletonShape.Line);
  });

  it('should take the shape it is given when one is set', () => {
    expect(render(SkeletonShape.Circle).dataset['shape']).toBe(SkeletonShape.Circle);
  });
});
