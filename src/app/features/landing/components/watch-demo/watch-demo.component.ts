import { ChangeDetectionStrategy, Component } from '@angular/core';
import { VideoEmbedComponent } from '@shared/components/video-embed/video-embed.component';
import { SHORT_VIDEO, TOUR_VIDEO } from '../../models/demo-videos.constants';

/**
 * "See it in action": the full tour on a wide screen beside the YouTube Short in a phone. Both
 * play in the page, and load nothing from YouTube until played.
 */
@Component({
  selector: 'app-watch-demo',
  imports: [VideoEmbedComponent],
  templateUrl: './watch-demo.component.html',
  styleUrl: './watch-demo.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WatchDemoComponent {
  protected readonly tour = TOUR_VIDEO;
  protected readonly short = SHORT_VIDEO;
}
