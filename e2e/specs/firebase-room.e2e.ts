import { axeFor, expect, test } from '../fixtures/test';
import { countStored } from '../fixtures/firestore-emulator';
import { JoinPage } from '../pages/join.page';
import { MyRoomsPage } from '../pages/my-rooms.page';
import { RoomPage } from '../pages/room.page';

/** The functions run a moment after the delete; the emulator's first call is slow to start. */
const ERASED = { timeout: 30_000 };

/**
 * The real Firestore and Auth SDKs against the emulators, in two browsers: the moderator creates
 * a room and a second person joins by its link, which the moderator is told about. Votes stay
 * secret until the flip, then both see the same result; a new room takes a changed card after the
 * flip, until the estimate is settled.
 */
test.describe('Firebase room', () => {
  test('should let a second browser join by link, vote and see the same result', async ({
    landing,
    page,
    browser,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const host = new RoomPage(page);
    await host.skipTour();
    await host.addStory('PAY-214 Save cards for later');
    await host.startVoting();
    await expect(host.storyTitle).toHaveText('Save cards for later');

    const guestContext = await browser.newContext({ reducedMotion: 'reduce' });
    try {
      const guestPage = await guestContext.newPage();
      // The room's link sends someone not yet in the room to the join form.
      const join = new JoinPage(guestPage, new URL(page.url()).pathname);
      await join.open();
      await expect(guestPage).toHaveURL(/\/join$/);
      // The terms come first: the room stays closed, and nobody is signed in, until then.
      await expect(guestPage.getByText('Sprint 42')).toHaveCount(0);
      expect((await axeFor(guestPage).analyze()).violations).toEqual([]);
      await join.acceptTerms();
      await expect(guestPage.getByRole('heading', { level: 1, name: 'Sprint 42' })).toBeVisible();
      expect((await axeFor(guestPage).analyze()).violations).toEqual([]);
      await join.pickAvatar('Whale');
      await join.join('Maya Patel');
      const guest = new RoomPage(guestPage);
      await expect(guest.storyTitle).toHaveText('Save cards for later');
      // The tour opens by itself only for the moderator.
      await expect(guest.tour).toBeHidden();
      // The moderator hears about the real person who just took a seat.
      await expect(page.getByRole('status')).toContainText('Maya joined the room');
      // Her animal reaches the moderator's screen through the rules and the live listener.
      await expect(host.avatarOf('Maya Patel')).toHaveAttribute('data-animal', 'whale');

      await host.card('5').click();
      // One vote of two: the round stays open.
      await expect(host.results).toBeHidden();
      await guest.card('5').click();

      // Auto-reveal flips the cards in the moderator's browser once both have voted.
      for (const room of [host, guest]) {
        await expect(room.results).toBeVisible();
        await expect(room.results).toContainText('Everyone agrees on 5');
      }
      await expect(host.acceptButton('5')).toBeVisible();
      await expect(guest.acceptButton('5')).toHaveCount(0);
    } finally {
      await guestContext.close();
    }
  });

  test('should flip by itself once the players vote when the moderator only facilitates', async ({
    landing,
    page,
    browser,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 43', true);
    const host = new RoomPage(page);
    await host.skipTour();
    await host.addStory('PAY-215 Export receipts');
    // Alone at the table, a facilitator is asked to invite the team: Start voting waits for a
    // player.
    await expect(host.startVotingButton).toHaveCount(0);

    const guestContext = await browser.newContext({ reducedMotion: 'reduce' });
    try {
      const guestPage = await guestContext.newPage();
      const join = new JoinPage(guestPage, new URL(page.url()).pathname);
      await join.open();
      await join.acceptTerms();
      await join.join('Maya Patel');
      const guest = new RoomPage(guestPage);
      await expect(guest.storyTitle).toHaveText('Export receipts');
      await host.startVoting();

      // The only player votes; the facilitator never does, and the cards still flip.
      await guest.card('8').click();

      for (const room of [host, guest]) {
        await expect(room.results).toBeVisible();
      }
      await expect(host.acceptButton('8')).toBeVisible();
    } finally {
      await guestContext.close();
    }
  });

  test('should let a player change their card after the flip in a new room', async ({
    landing,
    page,
    browser,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 46', true);
    const host = new RoomPage(page);
    await host.skipTour();
    await host.addStory('PAY-217 Split payments');
    // On from the start: the rules take the setting with the new room (ADR-0020).
    await host.openSettings();
    await expect(host.changeAfterFlipSwitch).toHaveAttribute('aria-checked', 'true');
    await host.closeSettings();

    const guestContext = await browser.newContext({ reducedMotion: 'reduce' });
    try {
      const guestPage = await guestContext.newPage();
      const join = new JoinPage(guestPage, new URL(page.url()).pathname);
      await join.open();
      await join.acceptTerms();
      await join.join('Maya Patel');
      const guest = new RoomPage(guestPage);
      await expect(guest.storyTitle).toHaveText('Split payments');
      await host.startVoting();
      await guest.card('3').click();
      await expect(host.acceptButton('3')).toBeVisible();

      // The results take the mat; the cards are a tab away. The rules let the vote change after
      // the flip, and the moderator is told.
      await expect(guest.results).toBeVisible();
      await guest.showCards();
      await expect(guestPage.getByText('Changed your mind?')).toBeVisible();
      await guest.card('5').click();
      await expect(page.getByRole('status')).toContainText('Maya changed 3 → 5');
      await expect(host.acceptButton('5')).toBeVisible();

      // Settled: the cards leave the table for good.
      await host.acceptButton('5').click();
      await expect(guest.matPager).toHaveCount(0);
      await expect(guest.card('5')).toHaveCount(0);
    } finally {
      await guestContext.close();
    }
  });

  test('should ask a returning guest to accept changed terms before using the room', async ({
    landing,
    page,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 45');
    const room = new RoomPage(page);
    await room.skipTour();

    // The terms changed since this browser accepted them (ADR-0018).
    await page.evaluate(() => {
      localStorage.setItem('planning-poker.terms', '2020-01-01');
    });
    await page.reload();
    const dialog = page.getByRole('alertdialog', { name: 'We’ve updated our terms' });
    await expect(dialog).toBeVisible();
    expect((await axeFor(page).analyze()).violations).toEqual([]);
    // It can't be waved away: Escape keeps it open, and Accept needs the tick.
    await page.keyboard.press('Escape');
    await dialog.getByRole('button', { name: 'Accept and continue' }).click();
    await expect(dialog.getByText('Tick the box to accept the terms first.')).toBeVisible();

    await dialog.getByRole('checkbox', { name: /accept the Terms/ }).check();
    await dialog.getByRole('button', { name: 'Accept and continue' }).click();

    await expect(dialog).toBeHidden();
    await expect(room.railAddStoryButton).toBeEnabled();

    // A guest whose rooms predate the terms is asked too, with words that fit.
    await page.evaluate(() => {
      localStorage.removeItem('planning-poker.terms');
    });
    await page.reload();
    await expect(page.getByRole('alertdialog', { name: 'Please accept our terms' })).toBeVisible();
  });

  test('should erase a seat when a player leaves, and everything when the moderator forgets', async ({
    landing,
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 44');
    const roomPath = new URL(page.url()).pathname;
    const roomId = roomPath.split('/').at(-1) ?? '';
    const host = new RoomPage(page);
    await host.skipTour();
    await host.addStory('PAY-216 Refunds');
    await host.startVoting();

    const guestContext = await browser.newContext({ reducedMotion: 'reduce' });
    try {
      const guestPage = await guestContext.newPage();
      const join = new JoinPage(guestPage, roomPath);
      await join.open();
      await join.acceptTerms();
      await join.join('Maya Patel');
      const guest = new RoomPage(guestPage);
      await guest.card('8').click();
      await expect.poll(() => countStored(roomId, 'votes')).toBe(1);

      // The player forgets it: their seat and vote go, the room stays.
      const guestRooms = new MyRoomsPage(guestPage);
      await guestRooms.open();
      await guestRooms.forget('Sprint 44');
      await expect(guestPage.getByText('You left the room.')).toBeVisible();
      await expect.poll(() => countStored(roomId, 'votes'), ERASED).toBe(0);
      expect(await countStored(roomId, 'participants')).toBe(1);

      // She joins again, and is in the room when its moderator deletes it.
      await join.open();
      await join.join('Maya Patel');
      await host.card('5').click();
      await expect(host.results).toBeHidden();
      const hostRooms = new MyRoomsPage(page);
      await hostRooms.open();
      await hostRooms.forget('Sprint 44');
      await expect(page.getByText('Room permanently deleted.')).toBeVisible();

      await expect(
        guestPage.getByRole('heading', { name: 'This room doesn’t exist' }),
      ).toBeVisible();
      for (const collection of ['participants', 'stories', 'votes']) {
        await expect.poll(() => countStored(roomId, collection), ERASED).toBe(0);
      }
    } finally {
      await guestContext.close();
    }
  });
});
