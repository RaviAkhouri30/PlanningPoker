import { TestBed } from '@angular/core/testing';
import { SHORT_VIDEO, TOUR_VIDEO } from '../../models/demo-videos.constants';
import { WatchDemoComponent } from './watch-demo.component';

describe('WatchDemoComponent', () => {
  function render(): HTMLElement {
    const fixture = TestBed.createComponent(WatchDemoComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should offer the full tour on a screen and the Short in a phone', () => {
    const embeds = [...render().querySelectorAll('app-video-embed')];

    expect(embeds.map((embed) => embed.getAttribute('data-shape'))).toEqual(['wide', 'tall']);
  });

  it('should caption each video under it', () => {
    const captions = [...render().querySelectorAll('figcaption')].map((item) => item.textContent);

    expect(captions).toEqual([TOUR_VIDEO.caption, SHORT_VIDEO.caption]);
  });

  it('should be the section the header links to as Watch', () => {
    expect(render().querySelector('section')?.id).toBe('watch');
  });
});
