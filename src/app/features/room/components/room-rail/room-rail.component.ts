import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SegmentedComponent } from '@shared/components/segmented/segmented.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { type ISegment } from '@shared/interfaces/i-segment';
import { RailTab } from '../../models/rail-tab.enum';
import { TourTarget } from '../../models/tour-target.enum';

/** Each tab's id back to its value. */
const TABS: ReadonlyMap<string, RailTab> = new Map(Object.values(RailTab).map((tab) => [tab, tab]));

/**
 * The room's side rail: a Stories | People switch, the list it picks (projected by the page), and
 * a footer button: "Add story" for the moderator on Stories, "Invite your team" on People.
 */
@Component({
  selector: 'app-room-rail',
  imports: [IconComponent, SegmentedComponent],
  templateUrl: './room-rail.component.html',
  styleUrl: './room-rail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomRailComponent {
  /** The list shown. */
  public readonly tab = input.required<RailTab>();
  /** How many stories the room has. */
  public readonly storyCount = input(0);
  /** How many people are in the room. */
  public readonly peopleCount = input(0);
  /** Whether this person moderates: only the moderator adds stories. */
  public readonly isModerator = input(false);

  /** Asked to show the other list. */
  public readonly tabPick = output<RailTab>();
  /** Asked to open the "Add a story" dialog. */
  public readonly addStory = output();
  /** Asked to open the invite dialog. */
  public readonly invite = output();

  protected readonly segments = computed((): readonly ISegment[] => [
    { id: RailTab.Stories, label: 'Stories', count: this.storyCount() },
    { id: RailTab.People, label: 'People', count: this.peopleCount() },
  ]);
  protected readonly tabs = RailTab;
  protected readonly panelId = 'room-rail-panel';
  /** The tour's "Add what to estimate" step points at the footer's Add story. */
  protected readonly addStoryTarget = TourTarget.AddStory;
  protected readonly plusIcon = IconName.Plus;
  protected readonly linkIcon = IconName.Link;

  /** Passes on a tab picked in the switch. */
  protected onTab(id: string): void {
    const tab = TABS.get(id);
    if (tab !== undefined) {
      this.tabPick.emit(tab);
    }
  }
}
