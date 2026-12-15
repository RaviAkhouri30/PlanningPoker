import { inject } from '@angular/core';
import { EMPTY, type Observable, tap } from 'rxjs';
import { type StoryStatus } from '@shared/enums/story-status.enum';
import { USAGE_LIMITS } from '@shared/constants/usage-limits.constants';
import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { ToastTone } from '@shared/enums/toast-tone.enum';
import { type Room } from '@shared/models/room.model';
import { type Story } from '@shared/models/story.model';
import { ToastService } from '@shared/services/toast.service';
import { type IRoomState, type StoryTab } from '../models/i-room-state';
import { ROOM_MESSAGES } from '../models/room-messages.constants';
import { RoomView } from '../models/room-view.builder';
import { type INewStory, type IStoryDraft, parseStoryDraft } from '../models/story-draft.util';
import { ModerationService } from '../services/moderation.service';
import { StoriesService } from '../services/stories.service';
import { type IRoomCommandHost } from './room-commands';
import { moderatedAction } from './moderated-action';
import { type IRoomAction } from './room.view-model';

/**
 * The moderator's story list and voting rounds: adding, editing and deleting stories, setting a
 * status by hand, and "Start voting" / "Stop voting". Nothing here starts a round on its own.
 * Built in the view model's injection context.
 */
export class StoryCommands {
  private readonly moderation = inject(ModerationService);
  private readonly stories = inject(StoriesService);
  private readonly toast = inject(ToastService);

  /**
   * @param host The view model.
   * @param queue Runs an action after the ones before it.
   */
  public constructor(
    private readonly host: IRoomCommandHost,
    private readonly queue: (action: IRoomAction) => void,
  ) {}

  /** "Start voting": opens a round on the story up next. Does nothing while one runs. */
  public startVoting(): void {
    this.moderate('Starting the vote', (room, state) => {
      const story = RoomView.upNext(state);
      return story === null || RoomView.activeStory(state) !== null
        ? EMPTY
        : this.moderation.select(room, story);
    });
  }

  /** "Stop voting": cancels the round, dropping its cards, and puts the story back to estimate. */
  public stopVoting(): void {
    this.moderate('Stopping the vote', (room, state) => {
      const story = RoomView.activeStory(state);
      return story === null
        ? EMPTY
        : this.moderation.stop(room, story).pipe(
            tap(() => {
              this.toast.show(ROOM_MESSAGES.votingStopped, ToastTone.Success);
            }),
          );
    });
  }

  /** A story's "Vote" button: votes on that story now. */
  public select(story: Story): void {
    this.moderate('Selecting a story', (room) =>
      room.activeStoryId === story.id ? EMPTY : this.moderation.select(room, story),
    );
  }

  /** Adds a story from the "Add a story" dialog, at the end of the list. It never starts a vote. */
  public addStory(story: INewStory): void {
    const title = story.text.trim();
    this.moderate('Adding a story', (room, state) => {
      if (title === '') {
        return EMPTY;
      }
      if (state.stories.length >= USAGE_LIMITS.storiesPerRoom) {
        this.toast.show(USAGE_MESSAGES.storiesFull, ToastTone.Error);
        return EMPTY;
      }
      const draft = parseStoryDraft(title, state.stories.length + 1, story.description);
      const order = Math.max(0, ...state.stories.map((item) => item.order)) + 1;
      return this.stories.add(room.id, draft, order).pipe(
        tap(() => {
          // The open dialog lists what was added; a toast would sit behind its backdrop.
          if (!this.host.view().addStoryOpen) {
            this.toast.show(ROOM_MESSAGES.storyAddedPrefix + draft.title, ToastTone.Success);
          }
        }),
      );
    });
  }

  /** Saves the edit dialog's story and closes it; a blank key or title is ignored. */
  public saveStory(draft: IStoryDraft): void {
    const storyId = this.host.view().editingStoryId;
    const key = draft.key.trim();
    const title = draft.title.trim();
    this.host.patch({ editingStoryId: null });
    if (storyId === null || key === '' || title === '') {
      return;
    }
    const description = draft.description.trim();
    this.moderate('Editing a story', (room) =>
      this.stories.edit(room.id, storyId, { key, title, description }),
    );
  }

  /** Deletes the story the moderator confirmed, and closes the confirmation. */
  public confirmDelete(): void {
    const story = this.storyById(this.host.view().deletingStoryId);
    this.host.patch({ deletingStoryId: null });
    if (story === null) {
      return;
    }
    this.moderate('Deleting a story', (room) =>
      this.moderation.remove(room, story).pipe(
        tap(() => {
          this.toast.show(ROOM_MESSAGES.storyDeletedPrefix + story.title, ToastTone.Success);
        }),
      ),
    );
  }

  /** Sets `story`'s status from its menu, and closes the menu. */
  public setStatus(story: Story, status: StoryStatus): void {
    this.host.patch({ statusMenuStoryId: null });
    this.moderate('Changing a story’s status', (room) =>
      story.status === status && room.activeStoryId !== story.id
        ? EMPTY
        : this.moderation.setStatus(room, story, status),
    );
  }

  /** Opens the edit dialog on `story`, or closes it with `null`. */
  public edit(story: Story | null): void {
    this.host.patch({ editingStoryId: story?.id ?? null, statusMenuStoryId: null });
  }

  /** Asks to confirm deleting `story`, or cancels with `null`. */
  public askToDelete(story: Story | null): void {
    this.host.patch({ deletingStoryId: story?.id ?? null, statusMenuStoryId: null });
  }

  /** Opens `story`'s status menu, or closes it when it is the open one (or with `null`). */
  public toggleStatusMenu(story: Story | null): void {
    const open = this.host.view().statusMenuStoryId;
    this.host.patch({ statusMenuStoryId: story === null || story.id === open ? null : story.id });
  }

  /** Shows which stories the panel lists. */
  public showTab(storyTab: StoryTab): void {
    this.host.patch({ storyTab });
  }

  /** Opens or closes the "Add a story" dialog. */
  public setAddStoryOpen(addStoryOpen: boolean): void {
    this.host.patch({ addStoryOpen });
  }

  private storyById(id: string | null): Story | null {
    return this.host.view().stories.find((story) => story.id === id) ?? null;
  }

  private moderate(
    label: string,
    write: (room: Room, state: IRoomState) => Observable<unknown>,
  ): void {
    this.queue(moderatedAction(this.host, label, write));
  }
}
