import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SegmentedComponent } from '@shared/components/segmented/segmented.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { SegmentedLook } from '@shared/enums/segmented-look.enum';
import { type StoryStatus } from '@shared/enums/story-status.enum';
import { type ISegment } from '@shared/interfaces/i-segment';
import { type Story } from '@shared/models/story.model';
import { StoryTab } from '../../models/i-room-state';
import { ROOM_MESSAGES } from '../../models/room-messages.constants';
import { storyRows } from '../../models/story-row';
import { StoryRowComponent } from '../story-row/story-row.component';

/** A status the moderator picked for a story from its menu. */
export interface IStatusPick {
  readonly story: Story;
  readonly status: StoryStatus;
}

/** How many stories each filter lists. */
export interface IStoryCounts {
  readonly active: number;
  readonly done: number;
  readonly all: number;
}

/** Each filter's id back to its tab. */
const TABS: ReadonlyMap<string, StoryTab> = new Map(
  Object.values(StoryTab).map((tab) => [tab, tab]),
);

/**
 * The room's stories in the rail: filters (To do, Done, All), the CSV download, and a row per
 * story with the moderator's Vote and ⋮ menu.
 */
@Component({
  selector: 'app-stories-list',
  imports: [IconComponent, SegmentedComponent, StoryRowComponent],
  templateUrl: './stories-list.component.html',
  styleUrl: './stories-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoriesListComponent {
  /** The stories the current filter lists. */
  public readonly stories = input.required<readonly Story[]>();
  /** How many stories each filter lists. */
  public readonly counts = input.required<IStoryCounts>();
  /** The filter shown. */
  public readonly tab = input.required<StoryTab>();
  /** The story being voted on, if any. */
  public readonly activeId = input<string | null>(null);
  /** Whether the round's cards are face up, for the round shown on the story being voted on. */
  public readonly revealed = input(false);
  /** Whether this person moderates (picks, edits and sets statuses). */
  public readonly isModerator = input(false);

  /** Asked to show another filter. */
  public readonly tabPick = output<StoryTab>();
  /** Asked to vote on this story next. */
  public readonly storyPick = output<Story>();
  /** Asked to edit this story. */
  public readonly storyEdit = output<Story>();
  /** Asked to delete this story. */
  public readonly storyDelete = output<Story>();
  /** A status was picked for a story. */
  public readonly statusPick = output<IStatusPick>();
  /** Asked to save the room's stories as a CSV file. */
  public readonly downloadCsv = output();

  protected readonly rows = computed(() => storyRows(this.stories(), this.activeId()));
  protected readonly filters = computed((): readonly ISegment[] => [
    { id: StoryTab.Active, label: 'To do', count: this.counts().active },
    { id: StoryTab.Done, label: 'Done', count: this.counts().done },
    { id: StoryTab.All, label: 'All', count: this.counts().all },
  ]);
  protected readonly emptyText = computed(() => {
    const { done, all } = this.counts();
    // Every story settled: the empty To do list is the room's finish line, not a blank.
    if (all > 0 && done === all && this.tab() === StoryTab.Active) {
      return ROOM_MESSAGES.allStoriesDone;
    }
    if (all > 0) {
      return ROOM_MESSAGES.noStoriesInTab;
    }
    return this.isModerator() ? ROOM_MESSAGES.noStoriesModerator : ROOM_MESSAGES.noStoriesPlayer;
  });
  protected readonly pills = SegmentedLook.Pills;
  protected readonly panelId = 'stories-filter-panel';
  protected readonly downloadIcon = IconName.Download;

  /** Passes on a filter picked in the switch. */
  protected onFilter(id: string): void {
    const tab = TABS.get(id);
    if (tab !== undefined) {
      this.tabPick.emit(tab);
    }
  }
}
