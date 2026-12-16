import { expect, test } from '../fixtures/test';
import { MyRoomsPage } from '../pages/my-rooms.page';
import { RoomPage } from '../pages/room.page';
import { TermsPage } from '../pages/terms.page';

/** The copyright footer on every page and the terms it links to. */
test.describe('Legal', () => {
  test('should link every page to the terms through the copyright footer', async ({
    landing,
    page,
  }) => {
    await landing.open();
    const footer = page.getByRole('contentinfo').filter({ hasText: 'All rights reserved' });

    await expect(footer).toContainText('© 2026 Ravi Akhouri');
    await footer.getByRole('link', { name: 'Terms of use' }).click();

    await expect(new TermsPage(page).heading).toBeVisible();
  });

  test('should say no account is needed, with no accessibility violations', async ({
    page,
    axe,
  }) => {
    const terms = new TermsPage(page);

    await terms.open();

    await expect(terms.accountsHeading).toBeVisible();
    expect((await axe().analyze()).violations).toEqual([]);
  });

  test('should show the privacy policy from the footer, with no accessibility violations', async ({
    landing,
    page,
    axe,
  }) => {
    await landing.open();

    await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeVisible();
    expect((await axe().analyze()).violations).toEqual([]);
  });

  test('should create no room until the terms are accepted', async ({ landing, page, axe }) => {
    await landing.open();
    await expect(landing.termsBox).not.toBeChecked();
    await landing.nameField.fill('Alex');

    await landing.createButton.click();

    await expect(page.getByText('Tick the box to accept the terms first.').first()).toBeVisible();
    // The box is easy to miss under the form: a toast says it too, and the focus goes to it.
    await expect(landing.toast).toContainText('accept the Terms of use');
    await expect(landing.termsBox).toBeFocused();
    await expect(page).toHaveURL(/\/$/);
    expect((await axe().analyze()).violations).toEqual([]);
  });

  test('should ask for the terms again for every new room', async ({ landing, page }) => {
    await landing.open();
    await landing.createRoom('Alex', 'Sprint 42');
    const room = new RoomPage(page);
    await room.skipTour();

    await room.pickFromMenu('My rooms');
    await new MyRoomsPage(page).newRoomLink.click();

    await expect(landing.termsBox).toBeVisible();
    await expect(landing.termsBox).not.toBeChecked();
  });

  test('should load nothing from Google before a room is opened', async ({ landing, page }) => {
    const hosts = new Set<string>();
    page.on('request', (request) => hosts.add(new URL(request.url()).hostname));

    await landing.open();

    expect([...hosts]).toEqual(['localhost']);
  });
});
