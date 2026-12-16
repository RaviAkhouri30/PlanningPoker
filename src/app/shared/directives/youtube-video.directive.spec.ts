import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { YoutubeVideoDirective } from './youtube-video.directive';

@Component({
  imports: [YoutubeVideoDirective],
  template: '<iframe title="Video" [appYoutubeVideo]="id()"></iframe>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
  public readonly id = signal('BEigPMPvfuw');
}

describe('YoutubeVideoDirective', () => {
  function render(id: string): HTMLIFrameElement | null {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.id.set(id);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('iframe');
  }

  it('should load the privacy-enhanced player when the id is a video id', () => {
    expect(render('BEigPMPvfuw')?.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/BEigPMPvfuw?autoplay=1&playsinline=1&rel=0',
    );
  });

  it('should leave the frame empty when the id could carry an address', () => {
    expect(render('x"><script>')?.getAttribute('src')).toBeNull();
  });
});
