import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BaseComponent } from '@shared/base/base-component';
import { RoomSkeletonComponent } from '@shared/components/room-skeleton/room-skeleton.component';
import { TermsUpdateDialogComponent } from '@shared/components/terms-update-dialog/terms-update-dialog.component';
import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { type Story } from '@shared/models/story.model';
import { firstNameOf } from '@shared/utils/display.util';
import { AddStoryDialogComponent } from './components/add-story-dialog/add-story-dialog.component';
import { CardPickerComponent } from './components/card-picker/card-picker.component';
import { ControlPanelComponent } from './components/control-panel/control-panel.component';
import { DeleteStoryDialogComponent } from './components/delete-story-dialog/delete-story-dialog.component';
import { EditStoryDialogComponent } from './components/edit-story-dialog/edit-story-dialog.component';
import { FacilitatorNoteComponent } from './components/facilitator-note/facilitator-note.component';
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
import { RailTab } from './models/rail-tab.enum';
import { ROOM_MESSAGES } from './models/room-messages.constants';
import { RoomView } from './models/room-view.builder';
import { TablePhase } from './models/table-phase.enum';
import { TourTarget } from './models/tour-target.enum';
import { RoomViewModel } from './view-models/room.view-model';

/** The card panel's heading and the line under it. */
interface IPickerText {
  readonly title: string;
  readonly hint: string;
}

/** The live planning room: the story bar, the table, the control panel and the rail. */
@Component({
  selector: 'app-room-page',
  imports: [
    RouterLink,
    RoomHeaderComponent,
    RoundBarComponent,
    RoomTableComponent,
    RoundStatusComponent,
    ResultsPanelComponent,
    TableWelcomeComponent,
    ControlPanelComponent,
    CardPickerComponent,
    FacilitatorNoteComponent,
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
  protected readonly watching = ROOM_MESSAGES.spectating;
  protected readonly toolsLater = ROOM_MESSAGES.toolsLater;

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
  /**
   * What the card panel says: open, locked by the timer, face up (or open to a change of mind),
   * or waiting for a round.
   */
  protected readonly picker = computed((): IPickerText => {
    if (this.model.activeStory() === null) {
      return { title: ROOM_MESSAGES.yourCards, hint: this.idlePrompt() };
    }
    if (this.model.view().room?.revealed === true) {
      return this.model.canVote()
        ? {
            title: ROOM_MESSAGES.changedMind,
            hint:
              ROOM_MESSAGES.changeUntilSettledPrefix +
              this.moderatorName() +
              ROOM_MESSAGES.changeUntilSettledSuffix,
          }
        : { title: ROOM_MESSAGES.cardsUp, hint: ROOM_MESSAGES.cardsLocked };
    }
    if (this.model.countdown.locked()) {
      return { title: ROOM_MESSAGES.timeUpTitle, hint: ROOM_MESSAGES.votingClosed };
    }
    return { title: ROOM_MESSAGES.pickCard, hint: ROOM_MESSAGES.changeUntilFlip };
  });

  /** With no round running: add a story, or the cards wait for "Start voting". */
  private idlePrompt(): string {
    return this.model.upNext() === null ? ROOM_MESSAGES.addStory : ROOM_MESSAGES.cardsWaiting;
  }

  private storyById(id: string | null): Story | null {
    return this.model.view().stories.find((story) => story.id === id) ?? null;
  }
}
