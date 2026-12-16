import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BaseComponent } from '@shared/base/base-component';
import { RoomSkeletonComponent } from '@shared/components/room-skeleton/room-skeleton.component';
import { TermsUpdateDialogComponent } from '@shared/components/terms-update-dialog/terms-update-dialog.component';
import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { type Story } from '@shared/models/story.model';
import { firstNameOf } from '@shared/utils/display.util';
import { AddStoryDialogComponent } from './components/add-story-dialog/add-story-dialog.component';
import { CardPickerComponent } from './components/card-picker/card-picker.component';
import { DeleteStoryDialogComponent } from './components/delete-story-dialog/delete-story-dialog.component';
import { EditStoryDialogComponent } from './components/edit-story-dialog/edit-story-dialog.component';
import { MAT_PANEL_ID, MatPagerComponent } from './components/mat-pager/mat-pager.component';
import { SettleBurstComponent } from './components/settle-burst/settle-burst.component';
import { InviteDialogComponent } from './components/invite-dialog/invite-dialog.component';
import { PeopleListComponent } from './components/people-list/people-list.component';
import { ResultsPanelComponent } from './components/results-panel/results-panel.component';
import { RoomHeaderComponent } from './components/room-header/room-header.component';
import { RoomRailComponent } from './components/room-rail/room-rail.component';
import { RoomSettingsComponent } from './components/room-settings/room-settings.component';
import { RoomTableComponent } from './components/room-table/room-table.component';
import { RoomTourComponent } from './components/room-tour/room-tour.component';
import { RoundBarComponent } from './components/round-bar/round-bar.component';
import { RoundStatusComponent } from './components/round-status/round-status.component';
import { RoundToolsComponent } from './components/round-tools/round-tools.component';
import { StoriesListComponent } from './components/stories-list/stories-list.component';
import { TableWelcomeComponent } from './components/table-welcome/table-welcome.component';
import { type IRoomState, RoomStatus, StoryTab } from './models/i-room-state';
import { MatPage } from './models/mat-page.enum';
import { RailTab } from './models/rail-tab.enum';
import { ROOM_MESSAGES } from './models/room-messages.constants';
import { RoomView } from './models/room-view.builder';
import { TablePhase } from './models/table-phase.enum';
import { TourTarget } from './models/tour-target.enum';
import { RoomViewModel } from './view-models/room.view-model';

/** The heading over your cards and the line beside it. */
interface IPickerText {
  readonly title: string;
  readonly hint: string;
}

/**
 * The live planning room: the story bar (with the moderator's round tools), the table (the round,
 * the results or your cards on its mat) and the rail.
 */
@Component({
  selector: 'app-room-page',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    RoomHeaderComponent,
    RoundBarComponent,
    RoomTableComponent,
    RoundStatusComponent,
    ResultsPanelComponent,
    TableWelcomeComponent,
    CardPickerComponent,
    MatPagerComponent,
    SettleBurstComponent,
    RoundToolsComponent,
    RoomRailComponent,
    StoriesListComponent,
    PeopleListComponent,
    RoomSettingsComponent,
    InviteDialogComponent,
    AddStoryDialogComponent,
    EditStoryDialogComponent,
    DeleteStoryDialogComponent,
    RoomTourComponent,
    RoomSkeletonComponent,
    TermsUpdateDialogComponent,
  ],
  templateUrl: './room-page.component.html',
  styleUrl: './room-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [RoomViewModel],
})
export default class RoomPageComponent extends BaseComponent<IRoomState> {
  protected override readonly model = inject(RoomViewModel);
  protected readonly statuses = RoomStatus;
  protected readonly phases = TablePhase;
  protected readonly usage = USAGE_MESSAGES;
  protected readonly targets = TourTarget;
  protected readonly railTabs = RailTab;
  protected readonly matPages = MatPage;
  protected readonly panelId = MAT_PANEL_ID;

  /** The tour points at whichever list the rail shows. */
  protected readonly railTarget = computed(() =>
    this.model.view().railTab === RailTab.Stories ? TourTarget.Stories : TourTarget.People,
  );
  protected readonly listed = computed(() =>
    RoomView.storiesFor(this.model.view(), this.model.view().storyTab),
  );
  protected readonly counts = computed(() => {
    const state = this.model.view();
    return {
      active: RoomView.storiesFor(state, StoryTab.Active).length,
      done: RoomView.storiesFor(state, StoryTab.Done).length,
      all: state.stories.length,
    };
  });
  /** The mat has more than one page: the pager shows. */
  protected readonly paged = computed(() => this.model.mat.pages().length > 1);
  /** The mat's pages by name: the round (the results after the flip) and your cards. */
  protected readonly matLabels = computed(
    (): ReadonlyMap<MatPage, string> =>
      new Map([
        [
          MatPage.Round,
          this.model.tablePhase() === TablePhase.Revealed
            ? ROOM_MESSAGES.matResults
            : ROOM_MESSAGES.matRound,
        ],
        [MatPage.Cards, ROOM_MESSAGES.matCards],
      ]),
  );
  /** The people online, for the header's presence stack. */
  protected readonly online = computed(() => this.model.seats().filter((seat) => seat.online));
  /** The share of the round's time left, for the header's ring. */
  protected readonly timeLeft = computed(() => {
    const total = this.model.view().room?.timerSeconds ?? 0;
    return total > 0 ? this.model.countdown.secondsLeft() / total : 1;
  });
  /** The moderator's first name, for "Ravi is settling the estimate." */
  protected readonly moderatorName = computed(() =>
    firstNameOf(this.model.view().room?.moderatorName ?? ''),
  );
  /** The story in the edit dialog, or `null`. */
  protected readonly editing = computed(() => this.storyById(this.model.view().editingStoryId));
  /** The story waiting for the delete confirmation, or `null`. */
  protected readonly deleting = computed(() => this.storyById(this.model.view().deletingStoryId));
  /** What the cards say above them: open, a change of mind after the flip, or time's up. */
  protected readonly picker = computed((): IPickerText => {
    if (this.model.view().room?.revealed === true) {
      return {
        title: ROOM_MESSAGES.changedMind,
        hint:
          ROOM_MESSAGES.changeUntilSettledPrefix +
          this.moderatorName() +
          ROOM_MESSAGES.changeUntilSettledSuffix,
      };
    }
    if (this.model.countdown.locked()) {
      return { title: ROOM_MESSAGES.timeUpTitle, hint: ROOM_MESSAGES.votingClosed };
    }
    return { title: ROOM_MESSAGES.pickCard, hint: ROOM_MESSAGES.changeUntilFlip };
  });

  private storyById(id: string | null): Story | null {
    return this.model.view().stories.find((story) => story.id === id) ?? null;
  }
}
