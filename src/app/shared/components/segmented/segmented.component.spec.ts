import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { SegmentedLook } from '@shared/enums/segmented-look.enum';
import { type ISegment } from '@shared/interfaces/i-segment';
import { SegmentedComponent } from './segmented.component';

const SEGMENTS: readonly ISegment[] = [
  { id: 'todo', label: 'To do', count: 3 },
  { id: 'done', label: 'Done', count: 0 },
  { id: 'all', label: 'All' },
];

describe('SegmentedComponent', () => {
  let fixture: ComponentFixture<SegmentedComponent>;
  let host: HTMLElement;
  let picked: string[];

  beforeEach(() => {
    fixture = TestBed.createComponent(SegmentedComponent);
    fixture.componentRef.setInput('segments', SEGMENTS);
    fixture.componentRef.setInput('selected', 'done');
    fixture.componentRef.setInput('label', 'Story filter');
    fixture.componentRef.setInput('controls', 'stories-panel');
    picked = [];
    fixture.componentInstance.segmentPick.subscribe((id) => picked.push(id));
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  const tabs = (): HTMLButtonElement[] => Array.from(host.querySelectorAll('[role="tab"]'));
  const press = (key: string): void => {
    tabs()
      .at(1)
      ?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  };

  it('should mark the chosen tab, make it the only tab stop and point it at the panel', () => {
    expect(tabs().map((tab) => tab.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    expect(tabs().map((tab) => tab.tabIndex)).toEqual([-1, 0, -1]);
    expect(tabs().at(1)?.getAttribute('aria-controls')).toBe('stories-panel');
    expect(tabs().at(0)?.getAttribute('aria-controls')).toBeNull();
    expect(host.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('Story filter');
  });

  it('should show counts only where given', () => {
    expect(
      Array.from(host.querySelectorAll('.segmented__count'), (count) => count.textContent),
    ).toEqual(['3', '0']);
  });

  it('should emit the tab when it is clicked', () => {
    tabs().at(2)?.click();

    expect(picked).toEqual(['all']);
  });

  it.each([
    ['ArrowRight', 'all'],
    ['ArrowDown', 'all'],
    ['ArrowLeft', 'todo'],
    ['ArrowUp', 'todo'],
    ['Home', 'todo'],
    ['End', 'all'],
  ])('should pick the next tab when %s is pressed', (key, id) => {
    press(key);

    expect(picked).toEqual([id]);
  });

  it('should wrap round when moving past the last tab', () => {
    fixture.componentRef.setInput('selected', 'all');
    fixture.detectChanges();

    press('ArrowRight');

    expect(picked).toEqual(['todo']);
  });

  it('should ignore other keys', () => {
    press('a');

    expect(picked).toEqual([]);
  });

  it('should take the look it is given and no panel when none is named', () => {
    fixture.componentRef.setInput('look', SegmentedLook.Pills);
    fixture.componentRef.setInput('controls', '');
    fixture.detectChanges();

    expect(host.dataset['look']).toBe(SegmentedLook.Pills);
    expect(tabs().at(1)?.getAttribute('aria-controls')).toBeNull();
  });
});
