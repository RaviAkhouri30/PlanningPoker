import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { VideoShape } from '@shared/enums/video-shape.enum';
import { VideoEmbedComponent } from './video-embed.component';

describe('VideoEmbedComponent', () => {
  function render(
    videoId = 'BEigPMPvfuw',
    shape = VideoShape.Wide,
  ): { element: HTMLElement; fixture: ComponentFixture<VideoEmbedComponent> } {
    const fixture = TestBed.createComponent(VideoEmbedComponent);
    fixture.componentRef.setInput('videoId', videoId);
    fixture.componentRef.setInput('title', 'The full tour');
    fixture.componentRef.setInput('label', 'Watch the tour');
    fixture.componentRef.setInput('poster', '/videos/tour-poster.webp');
    fixture.componentRef.setInput('shape', shape);
    fixture.detectChanges();
    return { element: fixture.nativeElement as HTMLElement, fixture };
  }

  function press(element: HTMLElement, fixture: ComponentFixture<VideoEmbedComponent>): void {
    element.querySelector<HTMLButtonElement>('.video__poster')?.click();
    fixture.detectChanges();
  }

  it('should show only our poster and a named play button before play is pressed', () => {
    const { element } = render();

    expect(element.querySelector('iframe')).toBeNull();
    expect(element.querySelector('img')?.getAttribute('src')).toBe('/videos/tour-poster.webp');
    expect(element.querySelector('button')?.textContent.replace(/\s+/g, ' ')).toContain(
      'Watch the tour: The full tour',
    );
  });

  it('should play the privacy-enhanced player in the page when play is pressed', () => {
    const { element, fixture } = render();

    press(element, fixture);

    const player = element.querySelector('iframe');
    expect(player?.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/BEigPMPvfuw?autoplay=1&playsinline=1&rel=0',
    );
    expect(player?.getAttribute('title')).toBe('The full tour');
    expect(element.querySelector('.video__poster')).toBeNull();
  });

  it('should never build a player for an id that is not a YouTube id', () => {
    const { element, fixture } = render('x" onload="alert(1)');

    press(element, fixture);

    expect(element.querySelector('iframe')).toBeNull();
  });

  it('should frame a Short as a phone and size its poster tall', () => {
    const { element } = render('TP5QrQOEg8U', VideoShape.Tall);

    expect(element.getAttribute('data-shape')).toBe('tall');
    expect(element.querySelector('img')?.getAttribute('height')).toBe('960');
  });

  it('should burst sparks while the play button is pointed at or focused', () => {
    const { element, fixture } = render();
    const button = element.querySelector<HTMLButtonElement>('.video__poster')!;

    button.dispatchEvent(new Event('pointerenter'));
    fixture.detectChanges();
    expect(element.querySelector('app-sparkles')).not.toBeNull();

    button.dispatchEvent(new Event('pointerleave'));
    fixture.detectChanges();
    expect(element.querySelector('app-sparkles')).toBeNull();
  });
});
