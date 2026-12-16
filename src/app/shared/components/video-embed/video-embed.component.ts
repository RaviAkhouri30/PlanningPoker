import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SparklesComponent } from '@shared/components/sparkles/sparkles.component';
import { VIDEO_FRAME, YOUTUBE_ID_PATTERN } from '@shared/constants/video.constants';
import { YoutubeVideoDirective } from '@shared/directives/youtube-video.directive';
import { IconName } from '@shared/enums/icon-name.enum';
import { VideoShape } from '@shared/enums/video-shape.enum';

/** The sparks around the play button: how many and how far they fly, in px. */
const SPARK_COUNT = 14;
const SPARK_SPREAD = 70;

/**
 * A YouTube video that plays in the page. Until it's pressed it is only our own poster and a play
 * button, so the page stays fast and nothing is sent to YouTube; pressing play swaps in the
 * privacy-enhanced player, already playing. The playing state is this control's own, like a menu
 * being open, so it has no view model.
 */
@Component({
  selector: 'app-video-embed',
  imports: [NgOptimizedImage, IconComponent, SparklesComponent, YoutubeVideoDirective],
  templateUrl: './video-embed.component.html',
  styleUrl: './video-embed.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-shape]': 'shape()' },
})
export class VideoEmbedComponent {
  /** The YouTube video id, e.g. `BEigPMPvfuw`. */
  public readonly videoId = input.required<string>();
  /** What the video is, for the play button and the player's title. */
  public readonly title = input.required<string>();
  /** The play button's words, e.g. "Watch the tour"; screen readers also hear the title. */
  public readonly label = input.required<string>();
  /** Our own copy of a frame, shown until play is pressed. */
  public readonly poster = input.required<string>();
  /** A wide screen or a phone. */
  public readonly shape = input(VideoShape.Wide);

  protected readonly playing = signal(false);
  /** Sparks fly from the play button each time it's pointed at or focused. */
  protected readonly sparkling = signal(false);
  protected readonly playIcon = IconName.Play;
  protected readonly sparkCount = SPARK_COUNT;
  protected readonly sparkSpread = SPARK_SPREAD;
  protected readonly width = computed(() =>
    this.shape() === VideoShape.Wide ? VIDEO_FRAME.long : VIDEO_FRAME.short,
  );
  protected readonly height = computed(() =>
    this.shape() === VideoShape.Wide ? VIDEO_FRAME.short : VIDEO_FRAME.long,
  );

  /** Whether the player is in the page: once play is pressed, and only for a real video id. */
  protected readonly showPlayer = computed(
    () => this.playing() && YOUTUBE_ID_PATTERN.test(this.videoId()),
  );

  /** Starts a burst of sparks when the play button is pointed at or focused, and ends it after. */
  protected sparkle(on: boolean): void {
    this.sparkling.set(on);
  }

  /** Swaps the poster for the player, which starts at once. */
  protected play(): void {
    this.playing.set(true);
  }
}
