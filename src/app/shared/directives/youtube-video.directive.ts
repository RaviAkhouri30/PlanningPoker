import { Directive, ElementRef, Renderer2, effect, inject, input } from '@angular/core';
import {
  YOUTUBE_EMBED_ORIGIN,
  YOUTUBE_EMBED_PARAMS,
  YOUTUBE_ID_PATTERN,
} from '@shared/constants/video.constants';

/**
 * Points an iframe at YouTube's privacy-enhanced player for one video.
 *
 * Security review (CLAUDE.md §10): this replaces a `bypassSecurityTrustResourceUrl` call. The
 * address is never data: it is a fixed https origin, an id checked against YOUTUBE_ID_PATTERN
 * (letters, digits, `-`, `_` only, so no scheme, host or query can be injected) and fixed
 * parameters. An id that fails the check leaves the frame empty. The ids come from our own
 * constants, never from user input.
 */
@Directive({ selector: 'iframe[appYoutubeVideo]' })
export class YoutubeVideoDirective {
  /** The video's 11-character YouTube id. */
  public readonly appYoutubeVideo = input.required<string>();

  private readonly frame = inject<ElementRef<HTMLIFrameElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);

  public constructor() {
    effect(() => {
      const id = this.appYoutubeVideo();
      if (YOUTUBE_ID_PATTERN.test(id)) {
        const url = YOUTUBE_EMBED_ORIGIN + id + YOUTUBE_EMBED_PARAMS;
        this.renderer.setProperty(this.frame.nativeElement, 'src', url);
      }
    });
  }
}
