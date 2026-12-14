import { TestBed } from '@angular/core/testing';
import { StoryCautionComponent } from './story-caution.component';

describe('StoryCautionComponent', () => {
  it('should warn against confidential stories when it shows', () => {
    const fixture = TestBed.createComponent(StoryCautionComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Keep it non-confidential.');
    expect(text).toContain('your responsibility');
  });
});
